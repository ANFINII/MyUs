import { useEffect } from 'react'
import { useRouter } from 'components/hooks/useRouter'

const MIN_RANGE = 240

export function useScrollDirection(): void {
  const router = useRouter()

  useEffect(() => {
    let last = 0
    delete document.documentElement.dataset.hideSidebar

    const handleScroll = (e: Event) => {
      if (!(e.target instanceof HTMLElement) || e.target.tagName !== 'MAIN') return
      const range = e.target.scrollHeight - e.target.clientHeight
      const top = Math.min(e.target.scrollTop, range)
      if (range <= MIN_RANGE || top <= 0 || top < last) delete document.documentElement.dataset.hideSidebar
      else if (top > last) document.documentElement.dataset.hideSidebar = ''
      last = top
    }

    document.addEventListener('scroll', handleScroll, true)
    return () => document.removeEventListener('scroll', handleScroll, true)
  }, [router.pathname])
}
