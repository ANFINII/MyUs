import { useEffect } from 'react'

const SCROLLBAR_HIDE_MS = 2000
const SCROLLBAR_ATTR = 'data-scrollbar'
const THUMB_CLASS = 'scrollbar_thumb'
const THUMB_WIDTH = 14
const THUMB_MIN_HEIGHT = 32

export function useScrollbar(): void {
  useEffect(() => {
    const timers = new WeakMap<Element, number>()
    const thumbs = new WeakMap<Element, HTMLDivElement>()
    const dragging = new WeakSet<Element>()
    let frame = 0

    const createThumb = (element: Element) => {
      const thumb = document.createElement('div')
      thumb.className = THUMB_CLASS

      thumb.addEventListener('pointerdown', (e) => {
        e.preventDefault()
        thumb.setPointerCapture(e.pointerId)
        dragging.add(element)
        const startY = e.clientY
        const startTop = element.scrollTop
        const ratio = (element.scrollHeight - element.clientHeight) / (element.clientHeight - thumb.offsetHeight)
        const handleMove = (ev: PointerEvent) => {
          element.scrollTop = startTop + (ev.clientY - startY) * ratio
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

      thumbs.set(element, thumb)
      return thumb
    }

    const moveThumb = (element: Element) => {
      const { scrollTop, scrollHeight, clientHeight } = element
      if (scrollHeight <= clientHeight) return
      if (getComputedStyle(element).scrollbarWidth === 'none') return
      const thumb = thumbs.get(element) ?? createThumb(element)
      if (!thumb.isConnected) {
        const host = element.closest('dialog') ?? document.body
        host.append(thumb)
      }
      const rect = element.getBoundingClientRect()
      const height = Math.max((clientHeight * clientHeight) / scrollHeight, THUMB_MIN_HEIGHT)
      const top = rect.top + element.clientTop + ((clientHeight - height) * scrollTop) / (scrollHeight - clientHeight)
      const left = rect.left + element.clientLeft + element.clientWidth - THUMB_WIDTH
      thumb.style.top = `${top}px`
      thumb.style.left = `${left}px`
      thumb.style.height = `${height}px`
    }

    const hideThumb = (element: Element) => {
      const thumb = thumbs.get(element)
      if (dragging.has(element) || thumb?.matches(':hover')) {
        scheduleHide(element)
        return
      }
      element.removeAttribute(SCROLLBAR_ATTR)
      thumb?.remove()
    }

    const scheduleHide = (element: Element) => {
      window.clearTimeout(timers.get(element))
      timers.set(element, window.setTimeout(() => hideThumb(element), SCROLLBAR_HIDE_MS))
    }

    const showThumb = (element: Element) => {
      element.setAttribute(SCROLLBAR_ATTR, '')
      moveThumb(element)
      scheduleHide(element)
    }

    const findScrollable = (target: EventTarget | null) => {
      let element = target instanceof Element ? target : null
      while (element) {
        if (element.scrollHeight > element.clientHeight && /auto|scroll/.test(getComputedStyle(element).overflowY)) return element
        element = element.parentElement
      }
      return null
    }

    const handleScroll = (e: Event) => {
      if (!(e.target instanceof Element)) return
      showThumb(e.target)
    }

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        const element = findScrollable(e.target)
        if (!element) return
        const rect = element.getBoundingClientRect()
        if (e.clientX >= rect.right - THUMB_WIDTH) showThumb(element)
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
