import { useEffect } from 'react'

type Axis = 'x' | 'y'

const SCROLLBAR_HIDE_MS = 1000
const RESIZE_IDLE_MS = 200
const THUMB_CLASS = 'scrollbar_thumb'
const THUMB_WIDTH = 14
const THUMB_MIN_LENGTH = 32
const AXES: Axis[] = ['y', 'x']

const metrics = (element: Element, axis: Axis) =>
  axis === 'y'
    ? { pos: element.scrollTop, size: element.scrollHeight, view: element.clientHeight }
    : { pos: element.scrollLeft, size: element.scrollWidth, view: element.clientWidth }

const coveredBottom = (element: Element, x: number, bottom: number) => {
  const hit = document.elementsFromPoint(x, bottom - 1).find((e) => !e.classList.contains(THUMB_CLASS))
  if (!hit || element.contains(hit)) return bottom
  let cover: Element | null = hit
  while (cover && getComputedStyle(cover).position !== 'fixed') cover = cover.parentElement
  if (!cover || cover.contains(element)) return bottom
  return Math.min(bottom, cover.getBoundingClientRect().top)
}

export function useScrollbar(): void {
  useEffect(() => {
    const timers = new WeakMap<Element, number>()
    const thumbs = { x: new WeakMap<Element, HTMLDivElement>(), y: new WeakMap<Element, HTMLDivElement>() }
    const tracks = new WeakMap<HTMLDivElement, number>()
    const dragging = new WeakSet<Element>()
    const active = new Set<Element>()
    let resizedAt = -RESIZE_IDLE_MS
    let frame = 0

    const createThumb = (element: Element, axis: Axis) => {
      const thumb = document.createElement('div')
      thumb.className = THUMB_CLASS

      thumb.addEventListener('pointerdown', (e) => {
        e.preventDefault()
        thumb.setPointerCapture(e.pointerId)
        dragging.add(element)
        const { pos, size, view } = metrics(element, axis)
        const start = axis === 'y' ? e.clientY : e.clientX
        const length = axis === 'y' ? thumb.offsetHeight : thumb.offsetWidth
        const ratio = (size - view) / ((tracks.get(thumb) ?? view) - length)

        const handleMove = (ev: PointerEvent) => {
          const next = pos + ((axis === 'y' ? ev.clientY : ev.clientX) - start) * ratio
          if (axis === 'y') element.scrollTop = next
          else element.scrollLeft = next
        }

        const handleUp = () => {
          dragging.delete(element)
          thumb.removeEventListener('pointermove', handleMove)
          scheduleHide(element)
        }

        thumb.addEventListener('pointermove', handleMove)
        thumb.addEventListener('pointerup', handleUp, { once: true })
        thumb.addEventListener('pointercancel', handleUp, { once: true })
      })

      thumb.addEventListener('wheel', (e) => element.scrollBy({ top: e.deltaY, left: e.deltaX }), { passive: true })

      thumbs[axis].set(element, thumb)
      return thumb
    }

    const moveThumb = (element: Element, axis: Axis) => {
      const { pos, size, view } = metrics(element, axis)
      if (size <= view) {
        thumbs[axis].get(element)?.remove()
        return
      }
      if (getComputedStyle(element).scrollbarWidth === 'none') return
      const thumb = thumbs[axis].get(element) ?? createThumb(element, axis)
      if (!thumb.isConnected) document.body.append(thumb)
      const rect = element.getBoundingClientRect()
      const left = rect.left + element.clientLeft
      const top = rect.top + element.clientTop
      const right = left + element.clientWidth
      const bottom = coveredBottom(element, axis === 'y' ? right - THUMB_WIDTH / 2 : left + element.clientWidth / 2, top + element.clientHeight)
      const track = axis === 'y' ? bottom - top : view
      const length = Math.max((track * view) / size, THUMB_MIN_LENGTH)
      const offset = ((track - length) * pos) / (size - view)
      tracks.set(thumb, track)
      if (axis === 'y') {
        thumb.style.top = `${top + offset}px`
        thumb.style.left = `${right - THUMB_WIDTH}px`
        thumb.style.width = `${THUMB_WIDTH}px`
        thumb.style.height = `${length}px`
      } else {
        thumb.style.top = `${bottom - THUMB_WIDTH}px`
        thumb.style.left = `${left + offset}px`
        thumb.style.width = `${length}px`
        thumb.style.height = `${THUMB_WIDTH}px`
      }
    }

    const hideThumb = (element: Element) => {
      const list = AXES.map((axis) => thumbs[axis].get(element))
      if (dragging.has(element) || list.some((thumb) => thumb?.matches(':hover'))) {
        scheduleHide(element)
        return
      }
      list.forEach((thumb) => thumb?.remove())
    }

    const scheduleHide = (element: Element) => {
      window.clearTimeout(timers.get(element))
      timers.set(element, window.setTimeout(() => hideThumb(element), SCROLLBAR_HIDE_MS))
    }

    const sync = () => {
      frame = 0
      active.forEach((element) => {
        const shown = AXES.filter((axis) => thumbs[axis].get(element)?.isConnected)
        if (!shown.length) active.delete(element)
        shown.forEach((axis) => moveThumb(element, axis))
      })
      if (active.size) frame = window.requestAnimationFrame(sync)
    }

    const showThumb = (element: Element, axes: Axis[]) => {
      if ('resizing' in document.documentElement.dataset || performance.now() - resizedAt < RESIZE_IDLE_MS) return
      axes.forEach((axis) => moveThumb(element, axis))
      active.add(element)
      if (!frame) frame = window.requestAnimationFrame(sync)
      scheduleHide(element)
    }

    const handleScroll = (e: Event) => {
      if (!(e.target instanceof Element)) return
      showThumb(e.target, AXES)
    }

    const handleResize = () => {
      resizedAt = performance.now()
      document.querySelectorAll(`.${THUMB_CLASS}`).forEach((thumb) => thumb.remove())
    }

    document.addEventListener('scroll', handleScroll, true)
    window.addEventListener('resize', handleResize)
    return () => {
      document.removeEventListener('scroll', handleScroll, true)
      window.removeEventListener('resize', handleResize)
      window.cancelAnimationFrame(frame)
    }
  }, [])
}
