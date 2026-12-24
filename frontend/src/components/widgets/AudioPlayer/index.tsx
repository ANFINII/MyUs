import { useRef, useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { hiresStreamQuery } from 'lib/query/options'
import { RepeatMode } from 'types/internal/media/common'
import { MediaType, PlayerColor } from 'utils/constants/enum'
import { audioBarColorMap, playerColorMap } from 'utils/constants/map'
import cx from 'utils/functions/cx'
import { formatTime } from 'utils/functions/datetime'
import { SKIP_SECONDS, gainVolume, getVolume, parseStartTime, saveVolume } from 'utils/functions/media/common'
import { useRouter } from 'components/hooks/useRouter'
import { useUser } from 'components/hooks/useUser'
import { useWatch } from 'components/hooks/useWatch'
import IconRepeat from 'components/parts/Icon/Repeat'
import IconSkip from 'components/parts/Icon/Skip'
import style from './AudioPlayer.module.scss'

const PLAY_EVENT = 'audioplayer:play'
const HIRES_RETRY_INTERVAL_MS = 60000

interface Props {
  src: string
  ulid?: string
  gain?: number
  playbackRate?: number
  autoPlay?: boolean
  isVolumeInline?: boolean
  isHires?: boolean
  repeat?: RepeatMode
  audioRef?: React.RefObject<HTMLAudioElement | null>
  isMain?: boolean
  className?: string
  onEnded?: () => void
  onRepeat?: () => void
  onTimeUpdate?: (time: number) => void
}

export default function AudioPlayer(props: Props): React.JSX.Element {
  const { src, ulid = '', gain = 0, playbackRate = 1, autoPlay = false, isVolumeInline = false, isHires = false, repeat = 'off', audioRef: sharedAudioRef, isMain = false, className, onEnded, onRepeat, onTimeUpdate } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { handleWatchPlay, handleWatchPause, handleWatchTimeUpdate } = useWatch(MediaType.Audio, ulid)
  const audioRef = useRef<HTMLAudioElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const volumeTrackRef = useRef<HTMLDivElement>(null)
  const wasPlayingRef = useRef(false)
  const resumeTimeRef = useRef(0)
  const isResumeRef = useRef(false)
  const retriedAtRef = useRef(0)
  const [isLoadedOnce, setIsLoadedOnce] = useState<boolean>(false)
  const [isHiresFailed, setIsHiresFailed] = useState<boolean>(false)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [isMuted, setIsMuted] = useState<boolean>(false)
  const [isVolumeOpen, setIsVolumeOpen] = useState<boolean>(false)
  const [currentTime, setCurrentTime] = useState<number>(0)
  const [duration, setDuration] = useState<number>(0)
  const [loaded, setLoaded] = useState<number>(0)
  const [volume, setVolume] = useState<number>(getVolume())
  const { data: stream, isError, refetch } = useQuery({ ...hiresStreamQuery(ulid), enabled: isHires })

  const isStream = isHires && !isHiresFailed && !isError
  const source = isStream ? stream?.url : src

  const seekToPosition = (clientX: number) => {
    const audio = audioRef.current
    const bar = barRef.current
    if (!audio || !bar || !isFinite(audio.duration)) return
    const rect = bar.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    audio.currentTime = ratio * audio.duration
  }

  const setVolumeFromPosition = (clientX: number, clientY: number) => {
    const audio = audioRef.current
    const track = volumeTrackRef.current
    if (!audio || !track) return
    const rect = track.getBoundingClientRect()
    const ratio = rect.width > rect.height ? (clientX - rect.left) / rect.width : 1 - (clientY - rect.top) / rect.height
    const newVolume = Math.max(0, Math.min(1, ratio))
    audio.volume = gainVolume(newVolume, gain)
    setVolume(newVolume)
    saveVolume(newVolume)
    if (newVolume > 0 && audio.muted) {
      audio.muted = false
      setIsMuted(false)
    }
  }

  const handlePlayPause = () => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) {
      audio.play()?.catch(() => {})
    } else {
      audio.pause()
    }
  }

  const handleSkip = (seconds: number) => () => {
    const audio = audioRef.current
    if (!audio || !isFinite(audio.duration)) return
    audio.currentTime = Math.max(0, Math.min(audio.duration, audio.currentTime + seconds))
  }

  const handleBarPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const audio = audioRef.current
    wasPlayingRef.current = !!audio && !audio.paused
    audio?.pause()
    seekToPosition(e.clientX)
  }

  const handleBarPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) seekToPosition(e.clientX)
  }

  const handleBarPointerUp = () => {
    if (wasPlayingRef.current) audioRef.current?.play()?.catch(() => {})
    wasPlayingRef.current = false
  }

  const handleMuteToggle = () => {
    const audio = audioRef.current
    if (!audio) return
    audio.muted = !audio.muted
    setIsMuted(audio.muted)
  }

  const handleVolumeClick = () => {
    const track = volumeTrackRef.current
    if (track && track.getClientRects().length === 0) {
      setIsVolumeOpen(true)
      return
    }
    if (isVolumeOpen) {
      setIsVolumeOpen(false)
      return
    }
    handleMuteToggle()
  }

  const handleVolumePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    setVolumeFromPosition(e.clientX, e.clientY)
  }

  const handleVolumePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) setVolumeFromPosition(e.clientX, e.clientY)
  }

  const handleTimeUpdate = () => {
    const audio = audioRef.current
    if (!audio || audio.readyState === 0) return
    resumeTimeRef.current = audio.currentTime
    setCurrentTime(audio.currentTime)
    onTimeUpdate?.(audio.currentTime)
    handleWatchTimeUpdate(audio.currentTime, audio.duration)
  }

  const handleLoadedMetadata = () => {
    const audio = audioRef.current
    if (!audio) return
    audio.volume = gainVolume(volume, gain)
    audio.playbackRate = playbackRate
    setDuration(audio.duration)
    if (isLoadedOnce) {
      audio.currentTime = resumeTimeRef.current
      if (isResumeRef.current) audio.play()?.catch(() => {})
      return
    }
    setIsLoadedOnce(true)
    if (autoPlay) audio.play()?.catch(() => {})
    const startTime = parseStartTime(String(router.query.t ?? ''))
    if (isMain && startTime > 0 && startTime < audio.duration) audio.currentTime = startTime
  }

  const handleProgress = () => {
    const audio = audioRef.current
    if (!audio?.buffered.length || !audio.duration) return
    setLoaded((audio.buffered.end(audio.buffered.length - 1) / audio.duration) * 100)
  }

  const handlePlay = () => {
    isResumeRef.current = true
    setIsPlaying(true)
    handleWatchPlay()
    window.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: audioRef.current }))
  }

  const handlePause = () => {
    if (audioRef.current?.readyState !== 0) isResumeRef.current = false
    setIsPlaying(false)
    handleWatchPause()
  }

  const handleAudioRef = (audio: HTMLAudioElement | null) => {
    audioRef.current = audio
    if (sharedAudioRef) sharedAudioRef.current = audio
  }

  const handleError = () => {
    if (!isStream) return
    const now = Date.now()
    if (now - retriedAtRef.current < HIRES_RETRY_INTERVAL_MS) return setIsHiresFailed(true)
    retriedAtRef.current = now
    refetch()
  }

  const handleEnded = () => {
    isResumeRef.current = false
    setIsPlaying(false)
    handleWatchPause()
    onEnded?.()
  }

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.playbackRate = playbackRate
  }, [playbackRate])

  useEffect(() => {
    const handleGlobalPlay = (e: Event) => {
      const audio = audioRef.current
      if (audio && (e as CustomEvent).detail !== audio) audio.pause()
    }

    window.addEventListener(PLAY_EVENT, handleGlobalPlay)
    return () => window.removeEventListener(PLAY_EVENT, handleGlobalPlay)
  }, [])

  const playedPercent = duration ? (currentTime / duration) * 100 : 0

  return (
    <div
      className={cx(style.player, isPlaying && style.playing, isMuted && style.muted, isVolumeInline && style.volume_inline, isVolumeOpen && style.volume_open, [PlayerColor.Yellow, PlayerColor.Pink, PlayerColor.White].includes(user.playerColor) && style.light, className)}
      style={{ '--player-color': playerColorMap[user.playerColor], '--bar-color': audioBarColorMap[user.audioBarColor] } as React.CSSProperties}
    >
      <div className={style.playpause} onClick={handlePlayPause}>
        <span className={style.icon} />
      </div>
      <div className={style.bar} ref={barRef} onPointerDown={handleBarPointerDown} onPointerMove={handleBarPointerMove} onPointerUp={handleBarPointerUp} onPointerCancel={handleBarPointerUp}>
        <div className={style.bar_loaded} style={{ width: `${loaded}%` }} />
        <div className={style.bar_played} style={{ width: `${playedPercent}%` }} />
        <span className={style.bar_time}>
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </span>
      </div>
      <div className={cx(style.skip, style.skip_back)} onClick={handleSkip(-SKIP_SECONDS)}>
        <IconSkip size="1.25em" type="back" />
      </div>
      <div className={cx(style.skip, style.skip_forward)} onClick={handleSkip(SKIP_SECONDS)}>
        <IconSkip size="1.25em" type="forward" />
      </div>
      {onRepeat && (
        <div title={t(`player.repeat.${repeat}`)} className={cx(style.skip, style.repeat, repeat !== 'off' && style.active)} onClick={onRepeat}>
          <IconRepeat size="1.25em" type={repeat === 'one' ? 'one' : 'all'} />
        </div>
      )}
      <div className={style.volume}>
        <div className={style.volume_button} onClick={handleVolumeClick}>
          <span className={style.icon} />
        </div>
        <div className={style.volume_adjust} onPointerDown={handleVolumePointerDown} onPointerMove={handleVolumePointerMove}>
          <div ref={volumeTrackRef}>
            <div style={{ '--volume': `${volume * 100}%` } as React.CSSProperties} />
          </div>
        </div>
      </div>
      <audio
        ref={handleAudioRef}
        data-player={isMain ? '' : undefined}
        src={source}
        preload={isStream ? 'metadata' : 'auto'}
        autoPlay={autoPlay && !isLoadedOnce}
        loop={repeat === 'one'}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onProgress={handleProgress}
        onPlay={handlePlay}
        onPause={handlePause}
        onError={handleError}
        onEnded={handleEnded}
      />
    </div>
  )
}
