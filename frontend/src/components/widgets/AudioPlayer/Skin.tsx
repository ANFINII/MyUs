import { useRef, useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Container, Hotkey, PlayButton, SeekButton, Time, TimeSlider } from '@videojs/react'
import { Audio } from '@videojs/react/audio'
import { RepeatMode } from 'types/internal/media/common'
import cx from 'utils/functions/cx'
import { SKIP_SECONDS, gainVolume, getVolume, saveVolume } from 'utils/functions/media/common'
import IconRepeat from 'components/parts/Icon/Repeat'
import IconSkip from 'components/parts/Icon/Skip'
import style from './AudioPlayer.module.scss'

const PLAY_EVENT = 'audioplayer:play'

interface Props {
  src: string
  gain?: number
  playbackRate?: number
  autoPlay?: boolean
  isVolumeInline?: boolean
  repeat?: RepeatMode
  audioRef?: React.RefObject<HTMLAudioElement | null>
  className?: string
  onEnded?: () => void
  onRepeat?: () => void
  onTimeUpdate?: (time: number) => void
}

export default function AudioPlayerSkin(props: Props): React.JSX.Element {
  const { src, gain = 0, playbackRate = 1, autoPlay = false, isVolumeInline = false, repeat = 'off', audioRef: sharedAudioRef, className, onEnded, onRepeat, onTimeUpdate } = props

  const { t } = useTranslation()
  const audioRef = useRef<HTMLAudioElement>(null)
  const volumeTrackRef = useRef<HTMLDivElement>(null)
  const [isMuted, setIsMuted] = useState<boolean>(false)
  const [isVolumeOpen, setIsVolumeOpen] = useState<boolean>(false)
  const [volume, setVolume] = useState<number>(getVolume())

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
    if (newVolume > 0 && audio.muted) audio.muted = false
  }

  const handleMuteToggle = () => {
    const audio = audioRef.current
    if (!audio) return
    audio.muted = !audio.muted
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

  const handleTimeUpdate = (e: React.SyntheticEvent<HTMLAudioElement>) => onTimeUpdate?.(e.currentTarget.currentTime)

  const handleLoadedMetadata = (e: React.SyntheticEvent<HTMLAudioElement>) => {
    e.currentTarget.volume = gainVolume(volume, gain)
  }

  const handleVolumeChange = (e: React.SyntheticEvent<HTMLAudioElement>) => setIsMuted(e.currentTarget.muted)

  const handlePlay = () => window.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: audioRef.current }))

  const handleAudioRef = (audio: HTMLAudioElement | null) => {
    audioRef.current = audio
    if (sharedAudioRef) sharedAudioRef.current = audio
  }

  const handleEnded = () => onEnded?.()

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

  return (
    <Container className={cx(style.player, isMuted && style.muted, isVolumeInline && style.volume_inline, isVolumeOpen && style.volume_open, className)}>
      <PlayButton
        className={style.playpause}
        render={(props) => (
          <button {...props}>
            <span className={style.icon} />
          </button>
        )}
      />
      <TimeSlider.Root className={style.bar}>
        <TimeSlider.Buffer className={style.bar_loaded} />
        <TimeSlider.Fill className={style.bar_played} />
        <span className={style.bar_time}>
          <Time.Value type="current" />
          <Time.Value type="duration" />
        </span>
      </TimeSlider.Root>
      <SeekButton
        seconds={-SKIP_SECONDS}
        className={cx(style.skip, style.skip_back)}
        render={(props) => (
          <button {...props}>
            <IconSkip size="1.2em" type="back" />
          </button>
        )}
      />
      <SeekButton
        seconds={SKIP_SECONDS}
        className={cx(style.skip, style.skip_forward)}
        render={(props) => (
          <button {...props}>
            <IconSkip size="1.2em" type="forward" />
          </button>
        )}
      />
      {onRepeat && (
        <div title={t(`player.repeat.${repeat}`)} className={cx(style.skip, style.repeat, repeat !== 'off' && style.active)} onClick={onRepeat}>
          <IconRepeat size="1.2em" type={repeat === 'one' ? 'one' : 'all'} />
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
      <Audio
        ref={handleAudioRef}
        src={src}
        preload="auto"
        autoPlay={autoPlay}
        loop={repeat === 'one'}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onVolumeChange={handleVolumeChange}
        onPlay={handlePlay}
        onEnded={handleEnded}
      />

      <Hotkey keys="Space" action="togglePaused" />
      <Hotkey keys="k" action="togglePaused" />
      <Hotkey keys="ArrowLeft" action="seekStep" value={-SKIP_SECONDS} />
      <Hotkey keys="j" action="seekStep" value={-SKIP_SECONDS} />
      <Hotkey keys="ArrowRight" action="seekStep" value={SKIP_SECONDS} />
      <Hotkey keys="l" action="seekStep" value={SKIP_SECONDS} />
      <Hotkey keys="m" action="toggleMuted" />
    </Container>
  )
}
