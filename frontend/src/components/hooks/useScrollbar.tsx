import { useEffect } from 'react'

const SCROLLBAR_HIDE_MS = 1000
const SCROLLBAR_ATTR = 'data-scrollbar'
const THUMB_CLASS = 'scrollbar_thumb'
const THUMB_WIDTH = 10
const THUMB_MIN_HEIGHT = 32

export function useScrollbar(): void {
  useEffect(() => {
    const timers = new WeakMap<Element, number>()
    const thumbs = new WeakMap<Element, HTMLDivElement>()

    const moveThumb = (element: Element) => {
      const { scrollTop, scrollHeight, clientHeight } = element
      if (scrollHeight <= clientHeight) return
      const thumb = thumbs.get(element) ?? document.createElement('div')
      if (!thumb.isConnected) {
        thumb.className = THUMB_CLASS
        const host = element.closest('dialog') ?? document.body
        host.append(thumb)
        thumbs.set(element, thumb)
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
      element.removeAttribute(SCROLLBAR_ATTR)
      thumbs.get(element)?.remove()
    }

    const handleScroll = (e: Event) => {
      if (!(e.target instanceof Element)) return
      const element = e.target
      element.setAttribute(SCROLLBAR_ATTR, '')
      moveThumb(element)
      window.clearTimeout(timers.get(element))
      timers.set(element, window.setTimeout(() => hideThumb(element), SCROLLBAR_HIDE_MS))
    }

    document.addEventListener('scroll', handleScroll, true)
    return () => document.removeEventListener('scroll', handleScroll, true)
  }, [])
}
