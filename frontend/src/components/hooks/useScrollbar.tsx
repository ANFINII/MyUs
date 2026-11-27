import { useEffect } from 'react'

const SCROLLBAR_HIDE_MS = 1000
const SCROLLBAR_ATTR = 'data-scrollbar'

export function useScrollbar(): void {
  useEffect(() => {
    const timers = new WeakMap<Element, number>()

    const handleScroll = (e: Event) => {
      if (!(e.target instanceof Element)) return
      const element = e.target
      element.setAttribute(SCROLLBAR_ATTR, '')
      window.clearTimeout(timers.get(element))
      timers.set(element, window.setTimeout(() => element.removeAttribute(SCROLLBAR_ATTR), SCROLLBAR_HIDE_MS))
    }

    document.addEventListener('scroll', handleScroll, true)
    return () => document.removeEventListener('scroll', handleScroll, true)
  }, [])
}
