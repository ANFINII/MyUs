import { useRef } from 'react'
import { postMediaWatch } from 'api/internal/media/read'
import { MediaType } from 'utils/constants/enum'

const WATCH_SEND_SECONDS = 15

interface OutProps {
  handleWatchPlay: () => void
  handleWatchPause: () => void
  handleWatchTimeUpdate: () => void
}

export function useWatch(mediaType: MediaType, ulid: string): OutProps {
  const startedAtRef = useRef<number | null>(null)

  const send = (isPlaying: boolean) => {
    const startedAt = startedAtRef.current
    if (startedAt === null) return
    const now = Date.now()
    const seconds = Math.floor((now - startedAt) / 1000)
    if (seconds < 1) {
      if (!isPlaying) startedAtRef.current = null
      return
    }
    startedAtRef.current = isPlaying ? startedAt + seconds * 1000 : null
    postMediaWatch({ ulid, mediaType, seconds })
  }

  const handleWatchPlay = () => {
    if (ulid === '') return
    startedAtRef.current = Date.now()
  }

  const handleWatchPause = () => send(false)

  const handleWatchTimeUpdate = () => {
    const startedAt = startedAtRef.current
    if (startedAt === null || Date.now() - startedAt < WATCH_SEND_SECONDS * 1000) return
    send(true)
  }

  return { handleWatchPlay, handleWatchPause, handleWatchTimeUpdate }
}
