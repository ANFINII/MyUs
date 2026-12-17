import { useEffect } from 'react'

export function useFullscreenLandscape(): void {
  useEffect(() => {
    const handleChange = () => {
      if (!window.matchMedia('(pointer: coarse)').matches) return
      const orientation = screen.orientation as ScreenOrientation & { lock?: (type: string) => Promise<void> }
      if (document.fullscreenElement) {
        orientation.lock?.('landscape').catch(() => {})
      } else {
        orientation.unlock?.()
      }
    }

    document.addEventListener('fullscreenchange', handleChange)
    return () => document.removeEventListener('fullscreenchange', handleChange)
  }, [])
}
