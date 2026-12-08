import { useCallback, useEffect, useRef, MouseEvent } from 'react'

interface OutProps {
  handleDrag: (e: MouseEvent, onMove: (clientX: number) => void) => void
}

export function useDragResize(): OutProps {
  const cleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    return () => cleanupRef.current?.()
  }, [])

  const handleDrag = useCallback((e: MouseEvent, onMove: (clientX: number) => void): void => {
    e.preventDefault()
    cleanupRef.current?.()
    const cursorStyle = document.createElement('style')
    cursorStyle.textContent = '* { cursor: col-resize !important; scrollbar-width: none !important; } *::-webkit-scrollbar, .scrollbar_thumb { display: none !important; }'
    document.head.appendChild(cursorStyle)
    document.documentElement.dataset.resizing = ''
    document.querySelectorAll('.scrollbar_thumb').forEach((thumb) => thumb.remove())
    document.body.style.userSelect = 'none'

    const handleMouseMove = (moveEvent: globalThis.MouseEvent): void => onMove(moveEvent.clientX)

    const handleMouseUp = (): void => {
      document.querySelectorAll('.scrollbar_thumb').forEach((thumb) => thumb.remove())
      cursorStyle.remove()
      document.body.style.userSelect = ''
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => delete document.documentElement.dataset.resizing))
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      cleanupRef.current = null
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
    cleanupRef.current = handleMouseUp
  }, [])

  return { handleDrag }
}
