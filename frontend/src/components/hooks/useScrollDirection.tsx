import { useEffect } from 'react'
import { useRouter } from 'components/hooks/useRouter'

export function useScrollDirection(): void {
  const router = useRouter()

  useEffect(() => {
    let last = 0
    delete document.documentElement.dataset.hideSidebar

    const handleScroll = (e: Event) => {
      if (!(e.target instanceof HTMLElement) || e.target.tagName !== 'MAIN') return
      const top = e.target.scrollTop
      if (top <= 0 || top < last) delete document.documentElement.dataset.hideSidebar
      else if (top > last) document.documentElement.dataset.hideSidebar = ''
      last = top
    }

    document.addEventListener('scroll', handleScroll, true)
    return () => document.removeEventListener('scroll', handleScroll, true)
  }, [router.pathname])
}
