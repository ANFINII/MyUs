import { useRef, useState, createContext } from 'react'
import { RepeatMode } from 'types/internal/media/common'
import { AudioOut } from 'api/schema/media'
import { shuffleItems } from 'utils/functions/common'

export interface AudioPlayerContextValue {
  current: AudioOut | undefined
  queue: AudioOut[]
  index: number
  playlistUlid: string
  audioRef: React.RefObject<HTMLAudioElement | null>
  isShuffle: boolean
  repeat: RepeatMode
  play: (queue: AudioOut[], index: number, playlistUlid?: string) => void
  playShuffle: (queue: AudioOut[], playlistUlid?: string) => void
  toggle: () => void
  next: () => void
  prev: () => void
  select: (index: number) => void
  toggleShuffle: () => void
  toggleRepeat: () => void
  close: () => void
}

export const AudioPlayerContext = createContext<AudioPlayerContextValue | undefined>(undefined)

const NEXT_REPEAT: Record<RepeatMode, RepeatMode> = { off: 'all', all: 'one', one: 'off' }

const shuffleFrom = (items: AudioOut[], first: AudioOut): AudioOut[] => [first, ...shuffleItems(items.filter((m) => m.ulid !== first.ulid))]

interface Props {
  children: React.ReactNode
}

export function AudioPlayerProvider(props: Props): React.JSX.Element {
  const { children } = props

  const audioRef = useRef<HTMLAudioElement>(null)
  const [index, setIndex] = useState<number>(0)
  const [isShuffle, setIsShuffle] = useState<boolean>(false)
  const [repeat, setRepeat] = useState<RepeatMode>('off')
  const [original, setOriginal] = useState<AudioOut[]>([])
  const [queue, setQueue] = useState<AudioOut[]>([])
  const [playlistUlid, setPlaylistUlid] = useState<string>('')

  const close = () => {
    setQueue([])
    setPlaylistUlid('')
  }

  const current = queue[index]

  const play = (items: AudioOut[], i: number, ulid = '') => {
    const first = items[i]
    if (!first || first.audio === '') return
    delete document.documentElement.dataset.hideSidebar
    setPlaylistUlid(ulid)
    const playable = items.filter((item) => item.audio !== '')
    setOriginal(playable)
    if (isShuffle) {
      setQueue(shuffleFrom(playable, first))
      setIndex(0)
      return
    }
    setQueue(playable)
    setIndex(playable.indexOf(first))
  }

  const playShuffle = (items: AudioOut[], ulid = '') => {
    const playable = items.filter((item) => item.audio !== '')
    if (playable.length === 0) return
    delete document.documentElement.dataset.hideSidebar
    setPlaylistUlid(ulid)
    setIsShuffle(true)
    setOriginal(playable)
    setQueue(shuffleItems(playable))
    setIndex(0)
  }

  const toggle = () => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) {
      audio.play()?.catch(() => {})
    } else {
      audio.pause()
    }
  }

  const replay = () => {
    const audio = audioRef.current
    if (!audio) return
    audio.currentTime = 0
    audio.play()?.catch(() => {})
  }

  const next = () => {
    if (index + 1 < queue.length) return setIndex(index + 1)
    if (repeat === 'off') return
    if (queue.length === 1) return replay()
    setIndex(0)
  }

  const toggleShuffle = () => {
    setIsShuffle(!isShuffle)
    if (!current) return
    if (isShuffle) {
      setQueue(original)
      setIndex(Math.max(original.findIndex((m) => m.ulid === current.ulid), 0))
      return
    }
    setQueue(shuffleFrom(queue, current))
    setIndex(0)
  }

  const prev = () => setIndex((i) => (i > 0 ? i - 1 : i))
  const select = (i: number) => setIndex(i)
  const toggleRepeat = () => setRepeat(NEXT_REPEAT[repeat])
  const value = { current, queue, index, playlistUlid, audioRef, isShuffle, repeat, play, playShuffle, toggle, next, prev, select, toggleShuffle, toggleRepeat, close }
  return <AudioPlayerContext.Provider value={value}>{children}</AudioPlayerContext.Provider>
}
