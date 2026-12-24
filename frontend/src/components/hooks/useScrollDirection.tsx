import { useEffect } from 'react'
import { useRouter } from 'components/hooks/useRouter'

const MIN_RANGE = 120
const MIN_RANGE_CHAT = 280

export function useScrollDirection(): void {
  const router = useRouter()

  useEffect(() => {
    let last = 0
    let lastRange = 0
    let lastSize = 0
    let lastTarget: HTMLElement | null = null
    delete document.documentElement.dataset.hideSidebar

    const handleScroll = (e: Event) => {
      if (!(e.target instanceof HTMLElement)) return
      const isMain = e.target.tagName === 'MAIN'
      if (!isMain && !('chatScroll' in e.target.dataset)) return
      const range = e.target.scrollHeight - e.target.clientHeight
      const top = Math.min(e.target.scrollTop, range)
      const size = isMain ? e.target.scrollHeight : range
      const isEnd = range < lastRange && top >= range - 1
      const isSame = e.target === lastTarget && size === lastSize && !isEnd
      if (range <= MIN_RANGE || top <= 0 || (isSame && top < last)) delete document.documentElement.dataset.hideSidebar
      else if (isSame && top > last && (isMain || (range > MIN_RANGE_CHAT && top < range - 1))) document.documentElement.dataset.hideSidebar = ''
      last = top
      lastRange = range
      lastSize = size
      lastTarget = e.target
    }

    document.addEventListener('scroll', handleScroll, true)
    return () => document.removeEventListener('scroll', handleScroll, true)
  }, [router.pathname])
}
