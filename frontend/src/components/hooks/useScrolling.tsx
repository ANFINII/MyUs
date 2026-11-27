import { useRef, useState, MouseEvent } from 'react'

const SCROLLBAR_HIDE_MS = 1000
const SCROLLBAR_EDGE = 15

interface OutProps {
  isScrollbarShown: boolean
  handleScroll: () => void
  handleMouseMove: (e: MouseEvent<HTMLElement>) => void
  handleMouseLeave: () => void
}

export function useScrolling(): OutProps {
  const timerRef = useRef<number>(0)
  const [isScrolling, setIsScrolling] = useState<boolean>(false)
  const [isEdge, setIsEdge] = useState<boolean>(false)

  const handleScroll = () => {
    setIsScrolling(true)
    window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setIsScrolling(false), SCROLLBAR_HIDE_MS)
  }

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    setIsEdge(e.clientX >= rect.right - SCROLLBAR_EDGE)
  }

  const handleMouseLeave = () => setIsEdge(false)

  return { isScrollbarShown: isScrolling || isEdge, handleScroll, handleMouseMove, handleMouseLeave }
}
