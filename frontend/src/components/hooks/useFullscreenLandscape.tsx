import { RefObject, useEffect } from 'react'

export function useFullscreenLandscape(ref: RefObject<HTMLDivElement | null>, isLandscape: boolean): void {
  useEffect(() => {
    const handleChange = () => {
      if (!window.matchMedia('(pointer: coarse)').matches) return
      const orientation = screen.orientation as ScreenOrientation & { lock?: (type: string) => Promise<void> }
      if (!document.fullscreenElement) return orientation.unlock?.()
      if (document.fullscreenElement !== ref.current) return
      if (isLandscape) {
        orientation.lock?.('landscape').catch(() => {})
      } else {
        orientation.unlock?.()
      }
    }

    if (document.fullscreenElement) handleChange()
    document.addEventListener('fullscreenchange', handleChange)
    return () => document.removeEventListener('fullscreenchange', handleChange)
  }, [ref, isLandscape])
}
