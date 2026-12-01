import { useRef } from 'react'
import { postAnalyticsWatch } from 'api/internal/analytics'
import { MediaType } from 'utils/constants/enum'

const WATCH_SEND_SECONDS = 15
const RETENTION_POSITIONS = 20

interface OutProps {
  handleWatchPlay: () => void
  handleWatchPause: () => void
  handleWatchTimeUpdate: (currentTime: number, duration: number) => void
}

export function useWatch(mediaType: MediaType, ulid: string): OutProps {
  const startedAtRef = useRef<number | null>(null)
  const playedRef = useRef<Set<number>>(new Set())
  const sentRef = useRef<Set<number>>(new Set())

  const send = (isPlaying: boolean) => {
    const startedAt = startedAtRef.current
    if (startedAt === null) return
    const seconds = Math.floor((Date.now() - startedAt) / 1000)
    const positions = [...playedRef.current].filter((position) => !sentRef.current.has(position))
    startedAtRef.current = isPlaying ? startedAt + seconds * 1000 : null
    if (seconds < 1 && positions.length === 0) return
    positions.forEach((position) => sentRef.current.add(position))
    postAnalyticsWatch({ ulid, mediaType, seconds, positions })
  }

  const handleWatchPlay = () => {
    if (ulid === '') return
    startedAtRef.current = Date.now()
  }

  const handleWatchPause = () => send(false)

  const handleWatchTimeUpdate = (currentTime: number, duration: number) => {
    const startedAt = startedAtRef.current
    if (startedAt === null) return
    if (isFinite(duration) && duration > 0) playedRef.current.add(Math.min(RETENTION_POSITIONS - 1, Math.floor((currentTime / duration) * RETENTION_POSITIONS)))
    if (Date.now() - startedAt < WATCH_SEND_SECONDS * 1000) return
    send(true)
  }

  return { handleWatchPlay, handleWatchPause, handleWatchTimeUpdate }
}
