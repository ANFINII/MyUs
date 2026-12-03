import { useEffect } from 'react'

type Axis = 'x' | 'y'

const SCROLLBAR_HIDE_MS = 2000
const THUMB_CLASS = 'scrollbar_thumb'
const THUMB_WIDTH = 14
const THUMB_MIN_LENGTH = 32
const AXES: Axis[] = ['y', 'x']

const metrics = (element: Element, axis: Axis) =>
  axis === 'y'
    ? { pos: element.scrollTop, size: element.scrollHeight, view: element.clientHeight }
    : { pos: element.scrollLeft, size: element.scrollWidth, view: element.clientWidth }

const isScrollable = (element: Element, axis: Axis) => {
  const { size, view } = metrics(element, axis)
  const overflow = axis === 'y' ? getComputedStyle(element).overflowY : getComputedStyle(element).overflowX
  return size > view && /auto|scroll/.test(overflow)
}

export function useScrollbar(): void {
  useEffect(() => {
    const timers = new WeakMap<Element, number>()
    const thumbs = { x: new WeakMap<Element, HTMLDivElement>(), y: new WeakMap<Element, HTMLDivElement>() }
    const dragging = new WeakSet<Element>()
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
        const ratio = (size - view) / (view - length)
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
      if (size <= view) return
      if (getComputedStyle(element).scrollbarWidth === 'none') return
      const thumb = thumbs[axis].get(element) ?? createThumb(element, axis)
      if (!thumb.isConnected) {
        const host = element.closest('dialog') ?? document.body
        host.append(thumb)
      }
      const rect = element.getBoundingClientRect()
      const length = Math.max((view * view) / size, THUMB_MIN_LENGTH)
      const offset = ((view - length) * pos) / (size - view)
      const left = rect.left + element.clientLeft
      const top = rect.top + element.clientTop
      if (axis === 'y') {
        thumb.style.top = `${top + offset}px`
        thumb.style.left = `${left + element.clientWidth - THUMB_WIDTH}px`
        thumb.style.width = `${THUMB_WIDTH}px`
        thumb.style.height = `${length}px`
      } else {
        thumb.style.top = `${top + element.clientHeight - THUMB_WIDTH}px`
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

    const showThumb = (element: Element, axes: Axis[]) => {
      axes.forEach((axis) => moveThumb(element, axis))
      scheduleHide(element)
    }

    const findScrollable = (target: EventTarget | null, axis: Axis) => {
      let element = target instanceof Element ? target : null
      while (element) {
        if (isScrollable(element, axis)) return element
        element = element.parentElement
      }
      return null
    }

    const handleScroll = (e: Event) => {
      if (!(e.target instanceof Element)) return
      showThumb(e.target, AXES)
    }

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        const elementY = findScrollable(e.target, 'y')
        if (elementY && e.clientX >= elementY.getBoundingClientRect().right - THUMB_WIDTH) showThumb(elementY, ['y'])
        const elementX = findScrollable(e.target, 'x')
        if (elementX && e.clientY >= elementX.getBoundingClientRect().bottom - THUMB_WIDTH) showThumb(elementX, ['x'])
      })
    }

    document.addEventListener('scroll', handleScroll, true)
    document.addEventListener('pointermove', handlePointerMove, { passive: true })
    return () => {
      document.removeEventListener('scroll', handleScroll, true)
      document.removeEventListener('pointermove', handlePointerMove)
      window.cancelAnimationFrame(frame)
    }
  }, [])
}
