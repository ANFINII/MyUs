import { useRef, useCallback, MouseEvent, RefCallback } from 'react'
import { getThreadWidth, saveThreadWidth } from 'utils/functions/media/chat'
import { useDragResize } from 'components/hooks/useDragResize'

const THREAD_MIN = 300
const THREAD_MAX_RATIO = 0.6

interface OutProps {
  threadRef: RefCallback<HTMLDivElement>
  handleThreadResize: (e: MouseEvent) => void
}

const applyThreadWidth = (element: HTMLDivElement, width: number): void => {
  element.style.width = `${width}px`
  element.style.flex = '0 1 auto'
}

export function useThreadResize(): OutProps {
  const threadElementRef = useRef<HTMLDivElement | null>(null)
  const { handleDrag } = useDragResize()

  const threadRef = useCallback((element: HTMLDivElement | null): void => {
    threadElementRef.current = element
    const width = getThreadWidth()
    if (element && width !== undefined) applyThreadWidth(element, width)
  }, [])

  const setThreadWidth = useCallback((width: number): void => {
    saveThreadWidth(width)
    if (threadElementRef.current) applyThreadWidth(threadElementRef.current, width)
  }, [])

  const handleThreadResize = useCallback(
    (e: MouseEvent): void => {
      handleDrag(e, (clientX) => {
        const maxWidth = window.innerWidth * THREAD_MAX_RATIO
        setThreadWidth(Math.max(THREAD_MIN, Math.min(window.innerWidth - clientX, maxWidth)))
      })
    },
    [handleDrag, setThreadWidth],
  )

  return { threadRef, handleThreadResize }
}
