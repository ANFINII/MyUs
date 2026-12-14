import { useRef, useCallback, MouseEvent, RefCallback } from 'react'
import { getNavWidth, saveNavWidth } from 'utils/functions/media/chat'
import { useDragResize } from 'components/hooks/useDragResize'

const NAV_BORDER = 1
const NAV_MIN = 56 + NAV_BORDER
const NAV_MAX_RATIO = 0.5
const SIDEBAR_LEFT = 72

interface OutProps {
  navRef: RefCallback<HTMLDivElement>
  handleNav: () => void
  handleResize: (e: MouseEvent) => void
}

export function useNavResize(): OutProps {
  const navElementRef = useRef<HTMLDivElement | null>(null)
  const navWidthRef = useRef<number>(Math.max(getNavWidth() ?? NAV_MIN, NAV_MIN))
  const { handleDrag } = useDragResize()

  const navRef = useCallback((element: HTMLDivElement | null): void => {
    navElementRef.current = element
    if (element) element.style.width = `${navWidthRef.current}px`
  }, [])

  const setNavWidth = useCallback((width: number): void => {
    navWidthRef.current = width
    saveNavWidth(width)
    if (navElementRef.current) {
      navElementRef.current.style.width = `${width}px`
    }
  }, [])

  const handleNav = (): void => {
    const quarter = (window.innerWidth - SIDEBAR_LEFT) / 4
    setNavWidth(navWidthRef.current > NAV_MIN ? NAV_MIN : quarter)
  }

  const handleResize = useCallback(
    (e: MouseEvent): void => {
      handleDrag(e, (clientX) => {
        const maxWidth = window.innerWidth * NAV_MAX_RATIO
        setNavWidth(Math.max(NAV_MIN, Math.min(clientX - SIDEBAR_LEFT + NAV_BORDER, maxWidth)))
      })
    },
    [handleDrag, setNavWidth],
  )

  return { navRef, handleNav, handleResize }
}
