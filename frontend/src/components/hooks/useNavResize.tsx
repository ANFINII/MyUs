import { useRef, MouseEvent, RefCallback } from 'react'
import { getNavWidth, saveNavWidth } from 'utils/functions/media/chat'
import { useDragResize } from 'components/hooks/useDragResize'

const NAV_MIN = 56
const NAV_MAX_RATIO = 0.5
const NAV_BORDER = 1

interface OutProps {
  navRef: RefCallback<HTMLDivElement>
  handleNav: () => void
  handleResize: (e: MouseEvent) => void
}

export function useNavResize(): OutProps {
  const navElementRef = useRef<HTMLDivElement | null>(null)
  const navWidthRef = useRef<number>(Math.max(getNavWidth() ?? NAV_MIN, NAV_MIN))
  const { handleDrag } = useDragResize()

  const navRef = (element: HTMLDivElement | null): void => {
    navElementRef.current = element
    if (element) element.style.width = `${navWidthRef.current}px`
  }

  const navLeft = (): number => navElementRef.current?.getBoundingClientRect().left ?? 0

  const setNavWidth = (width: number): void => {
    navWidthRef.current = width
    saveNavWidth(width)
    if (navElementRef.current) {
      navElementRef.current.style.width = `${width}px`
    }
  }

  const handleNav = (): void => {
    const quarter = (window.innerWidth - navLeft()) / 4
    setNavWidth(navWidthRef.current > NAV_MIN ? NAV_MIN : quarter)
  }

  const handleResize = (e: MouseEvent): void => {
    handleDrag(e, (clientX) => {
      const maxWidth = window.innerWidth * NAV_MAX_RATIO
      setNavWidth(Math.max(NAV_MIN, Math.min(clientX - navLeft() + NAV_BORDER, maxWidth)))
    })
  }

  return { navRef, handleNav, handleResize }
}
