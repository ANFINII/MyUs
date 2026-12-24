import { useRef, useState, createContext } from 'react'
import { useQuery } from '@tanstack/react-query'
import { hiresListQuery } from 'lib/query/options'
import { AudioTrack, RepeatMode } from 'types/internal/media/common'
import { shuffleItems } from 'utils/functions/common'
import { getIsHires, saveIsHires } from 'utils/functions/media/common'
import { useUser } from 'components/hooks/useUser'

export interface AudioPlayerContextValue {
  current: AudioTrack | undefined
  queue: AudioTrack[]
  index: number
  playlistUlid: string
  audioRef: React.RefObject<HTMLAudioElement | null>
  startTimeRef: React.RefObject<number>
  speed: number
  isShuffle: boolean
  isHires: boolean
  isHiresOnly: boolean
  repeat: RepeatMode
  isPlayableHires: (audio: AudioTrack) => boolean
  play: (queue: AudioTrack[], index: number, playlistUlid?: string, isOnly?: boolean) => void
  playAt: (audio: AudioTrack, time: number, queue?: AudioTrack[]) => void
  playShuffle: (queue: AudioTrack[], playlistUlid?: string, isOnly?: boolean) => void
  toggle: () => void
  next: () => void
  prev: () => void
  select: (index: number) => void
  toggleShuffle: () => void
  toggleRepeat: () => void
  toggleHires: () => void
  setSpeed: (speed: number) => void
  setIsHiresOnly: (isOnly: boolean) => void
  close: () => void
}

export const AudioPlayerContext = createContext<AudioPlayerContextValue | undefined>(undefined)

const NEXT_REPEAT: Record<RepeatMode, RepeatMode> = { off: 'all', all: 'one', one: 'off' }

const shuffleFrom = (items: AudioTrack[], first: AudioTrack): AudioTrack[] => [first, ...shuffleItems(items.filter((m) => m.ulid !== first.ulid))]

interface Props {
  children: React.ReactNode
}

export function AudioPlayerProvider(props: Props): React.JSX.Element {
  const { children } = props

  const { user } = useUser()
  const { data: hiresList } = useQuery({ ...hiresListQuery(), enabled: user.isActive })
  const audioRef = useRef<HTMLAudioElement>(null)
  const startTimeRef = useRef(0)
  const [speed, setSpeed] = useState<number>(1)
  const [index, setIndex] = useState<number>(0)
  const [isShuffle, setIsShuffle] = useState<boolean>(false)
  const [isHires, setIsHires] = useState<boolean>(getIsHires)
  const [isHiresOnly, setIsHiresOnly] = useState<boolean>(false)
  const [repeat, setRepeat] = useState<RepeatMode>('off')
  const [original, setOriginal] = useState<AudioTrack[]>([])
  const [queue, setQueue] = useState<AudioTrack[]>([])
  const [playlistUlid, setPlaylistUlid] = useState<string>('')

  const close = () => {
    setQueue([])
    setPlaylistUlid('')
  }

  const current = queue[index]
  const hiresUlids = new Set(user.isActive ? hiresList?.ulids : [])
  const isPlayableHires = (audio: AudioTrack) => audio.audio !== '' && hiresUlids.has(audio.ulid)
  const isFiltered = isHiresOnly && queue.some(isPlayableHires)
  const isAllowed = (audio: AudioTrack) => !isFiltered || isPlayableHires(audio)

  const play = (items: AudioTrack[], i: number, ulid = '', isOnly = false) => {
    const playable = items.filter((item) => item.audio !== '')
    const isOnlyHires = isOnly && playable.some(isPlayableHires)
    const picked = items[i]
    const first = isOnlyHires && picked && !isPlayableHires(picked) ? playable.find(isPlayableHires) : picked
    if (!first || first.audio === '') return
    startTimeRef.current = 0
    delete document.documentElement.dataset.hideSidebar
    setPlaylistUlid(ulid)
    setIsHiresOnly(isOnlyHires)
    setOriginal(playable)
    if (isShuffle) {
      setQueue(shuffleFrom(playable, first))
      setIndex(0)
      return
    }
    setQueue(playable)
    setIndex(playable.indexOf(first))
  }

  const playAt = (audio: AudioTrack, time: number, items: AudioTrack[] = [audio]) => {
    play(
      items,
      Math.max(
        items.findIndex((m) => m.ulid === audio.ulid),
        0,
      ),
    )
    startTimeRef.current = time
  }

  const playShuffle = (items: AudioTrack[], ulid = '', isOnly = false) => {
    const playable = items.filter((item) => item.audio !== '')
    if (playable.length === 0) return
    startTimeRef.current = 0
    delete document.documentElement.dataset.hideSidebar
    setPlaylistUlid(ulid)
    setIsShuffle(true)
    setIsHiresOnly(isOnly && playable.some(isPlayableHires))
    setOriginal(playable)
    const shuffled = shuffleItems(playable)
    setQueue(isOnly ? [...shuffled.filter(isPlayableHires), ...shuffled.filter((item) => !isPlayableHires(item))] : shuffled)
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
    const after = queue.findIndex((item, i) => i > index && isAllowed(item))
    if (after >= 0) return setIndex(after)
    if (repeat === 'off') return
    const head = queue.findIndex(isAllowed)
    if (head === index) return replay()
    setIndex(head)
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

  const toggleHires = () => {
    saveIsHires(!isHires)
    setIsHires(!isHires)
  }

  const prev = () => {
    const before = queue.slice(0, index).map(isAllowed).lastIndexOf(true)
    if (before >= 0) setIndex(before)
  }

  const select = (i: number) => setIndex(i)
  const toggleRepeat = () => setRepeat(NEXT_REPEAT[repeat])
  const value = { current, queue, index, playlistUlid, audioRef, startTimeRef, speed, isShuffle, isHires, isHiresOnly, repeat, isPlayableHires, play, playAt, playShuffle, toggle, next, prev, select, toggleShuffle, toggleRepeat, toggleHires, setSpeed, setIsHiresOnly, close }
  return <AudioPlayerContext.Provider value={value}>{children}</AudioPlayerContext.Provider>
}
