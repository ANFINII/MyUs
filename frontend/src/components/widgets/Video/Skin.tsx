import { KeyboardEvent, PointerEvent, SyntheticEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AirPlayButton,
  BufferingIndicator,
  Container,
  Controls,
  ErrorDialog,
  Gesture,
  Hotkey,
  MuteButton,
  PiPButton,
  PlayButton,
  SeekIndicator,
  Slider,
  StatusIndicator,
  Time,
  TimeSlider,
  Tooltip,
  VolumeIndicator,
  VolumeSlider,
} from '@videojs/react'
import { AirPlayEnterIcon, AirPlayExitIcon, PipEnterIcon, PipExitIcon, VolumeHighIcon, VolumeLowIcon, VolumeOffIcon } from '@videojs/react/icons'
import { HlsJsVideo } from '@videojs/react/media/hlsjs-video'
import { VideoOut } from 'api/schema/media'
import { MediaType, VideoType } from 'utils/constants/enum'
import { barColorMap } from 'utils/constants/map'
import cx from 'utils/functions/cx'
import { SKIP_SECONDS, getVolume, parseStartTime, saveVolume } from 'utils/functions/media/common'
import { clearResumeTime, getResumeTime, saveResumeTime, sceneThumbnails } from 'utils/functions/media/video'
import { usePhonePortrait } from 'components/hooks/usePhonePortrait'
import { useRouter } from 'components/hooks/useRouter'
import { useUser } from 'components/hooks/useUser'
import { useVideoPip } from 'components/hooks/useVideoPip'
import { useWatch } from 'components/hooks/useWatch'
import IconFullscreen from 'components/parts/Icon/Fullscreen'
import IconPlay from 'components/parts/Icon/Play'
import IconSkipTrack from 'components/parts/Icon/SkipTrack'
import IconTheater from 'components/parts/Icon/Theater'
import VideoButtonTooltip from './ButtonTooltip'
import VideoSettingsMenu from './SettingsMenu'
import { usePlayer } from './player'
import style from './Video.module.scss'

const RESUME_MIN_SECONDS = 10
const RESUME_SAVE_SECONDS = 5
const AD_BREAK_SECONDS = 600
const AD_BREAK_END_SECONDS = 10
const DOUBLE_TAP_MS = 300

interface Props {
  src: string
  poster: string
  ulid: string
  scene: string
  autoPlay: boolean
  isAdvertise: boolean
  isTheater: boolean
  seriesItems: VideoOut[]
  renderBreak?: (onEnd: () => void) => React.ReactNode
  onSelect?: (ulid: string) => void
  onTheater?: () => void
}

export default function VideoSkin(props: Props): React.JSX.Element {
  const { src, poster, ulid, scene, autoPlay, isAdvertise, isTheater, seriesItems, renderBreak, onSelect, onTheater } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const isPhonePortrait = usePhonePortrait()
  const store = usePlayer()
  const duration = usePlayer((s) => s.duration)
  const { open, close } = useVideoPip()
  const { handleWatchPlay, handleWatchPause, handleWatchTimeUpdate } = useWatch(MediaType.Video, isAdvertise ? '' : ulid)
  const containerRef = useRef<HTMLDivElement>(null)
  const mediaRef = useRef<HTMLVideoElement>(null)
  const savedTimeRef = useRef<number>(0)
  const nextBreakRef = useRef<number>(AD_BREAK_SECONDS)
  const lastTapRef = useRef<number>(0)
  const [isBreak, setIsBreak] = useState<boolean>(false)
  const [isFull, setIsFull] = useState<boolean>(false)
  const [isLandscape, setIsLandscape] = useState<boolean>(false)

  const thumbnails = sceneThumbnails(scene, duration)
  const tracks = seriesItems.filter((item) => item.type !== VideoType.Short)
  const trackIndex = tracks.findIndex((item) => item.ulid === ulid)
  const hasTracks = trackIndex >= 0 && tracks.length > 1
  const prev = tracks[trackIndex - 1]
  const next = tracks[trackIndex + 1]
  const prevLabel = prev ? t('video.prev', { title: prev.title }) : undefined
  const nextLabel = next ? t('video.next', { title: next.title }) : undefined
  const fullLabel = isFull ? t('video.fullscreenExit') : t('video.fullscreen')
  const isRotate = isFull && isPhonePortrait && isLandscape
  const sliderOrientation = isRotate ? 'vertical' : 'horizontal'
  const handleResize = (e: SyntheticEvent<HTMLVideoElement>) => setIsLandscape(e.currentTarget.videoWidth > e.currentTarget.videoHeight)
  const handleVolumeChange = (e: SyntheticEvent<HTMLVideoElement>) => saveVolume(e.currentTarget.volume)

  const handleFull = () => {
    const container = containerRef.current
    if (!container) return
    if (isFull) {
      container.hidePopover()
      container.removeAttribute('popover')
    } else {
      container.popover = 'manual'
      container.showPopover()
    }
    setIsFull(!isFull)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key === 't') onTheater?.()
    if (e.key === 'f' && !isAdvertise) handleFull()
    if (e.key === 'Escape' && isFull && !(e.target as Element).closest('[role="menu"]')) handleFull()
  }

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!isRotate || e.pointerType !== 'touch' || (e.target as Element).closest(`button, [role="menu"], .${style.content}`)) return
    const isDouble = e.timeStamp - lastTapRef.current < DOUBLE_TAP_MS
    lastTapRef.current = isDouble ? 0 : e.timeStamp
    if (!isDouble) return
    const key = e.clientY > window.innerHeight / 2 ? 'ArrowLeft' : 'ArrowRight'
    e.currentTarget.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true }))
  }

  const sliderStyle = (state: { value: number; dragging: boolean; pointerPercent: number }) => {
    const percent = state.dragging ? state.pointerPercent : (state.value / duration) * 100
    return { '--media-slider-fill': `${percent}%` } as React.CSSProperties
  }

  const handleContainer = (el: HTMLDivElement | null) => {
    containerRef.current = el
    if (!el || isAdvertise) return
    el.focus({ preventScroll: true })
    return () => {
      const media = mediaRef.current
      if (!media || media.paused || media.ended) return close()
      open({ ulid, src, time: media.currentTime })
    }
  }

  const handleLoadedMetadata = (e: SyntheticEvent<HTMLVideoElement>) => {
    const media = e.currentTarget
    media.volume = getVolume()
    if (isAdvertise) return
    const startTime = parseStartTime(String(router.query.t ?? ''))
    const isStart = startTime > 0 && startTime < media.duration
    const time = isStart ? startTime : getResumeTime(ulid)
    if (!isStart && (time < RESUME_MIN_SECONDS || time > media.duration - RESUME_MIN_SECONDS)) return
    media.currentTime = time
    nextBreakRef.current = (Math.floor(time / AD_BREAK_SECONDS) + 1) * AD_BREAK_SECONDS
  }

  const handleTimeUpdate = (e: SyntheticEvent<HTMLVideoElement>) => {
    const media = e.currentTarget
    const current = media.currentTime
    handleWatchTimeUpdate(current, media.duration)
    if (renderBreak && current >= nextBreakRef.current && current < media.duration - AD_BREAK_END_SECONDS) {
      nextBreakRef.current = (Math.floor(current / AD_BREAK_SECONDS) + 1) * AD_BREAK_SECONDS
      media.pause()
      setIsBreak(true)
    }
    if (Math.abs(current - savedTimeRef.current) < RESUME_SAVE_SECONDS) return
    savedTimeRef.current = current
    if (current >= RESUME_MIN_SECONDS) saveResumeTime(ulid, current)
  }

  const handlePause = (e: SyntheticEvent<HTMLVideoElement>) => {
    handleWatchPause()
    const current = e.currentTarget.currentTime
    if (current >= RESUME_MIN_SECONDS) saveResumeTime(ulid, current)
  }

  const handleEnded = () => {
    handleWatchPause()
    clearResumeTime(ulid)
    if (next) onSelect?.(next.ulid)
  }

  const handleBreakEnd = async () => {
    setIsBreak(false)
    await store.play()
  }

  const handleSelect = (item: VideoOut) => () => {
    mediaRef.current?.pause()
    onSelect?.(item.ulid)
  }

  return (
    <Container
      ref={handleContainer}
      onKeyDown={handleKeyDown}
      onPointerUp={handlePointerUp}
      className={cx(style.player, isTheater && style.theater, isRotate && style.rotated)}
      style={{ '--bar-color': barColorMap[user.barColor] } as React.CSSProperties}
    >
      <HlsJsVideo
        src={src}
        data-player={isAdvertise ? undefined : ''}
        preload="auto"
        ref={mediaRef}
        onEnded={isAdvertise ? undefined : handleEnded}
        onLoadedMetadata={handleLoadedMetadata}
        onPause={isAdvertise ? undefined : handlePause}
        onPlay={isAdvertise ? undefined : handleWatchPlay}
        onResize={handleResize}
        onTimeUpdate={isAdvertise ? undefined : handleTimeUpdate}
        onVolumeChange={handleVolumeChange}
        className={style.media}
        autoPlay={autoPlay}
        crossOrigin="anonymous"
        muted={isAdvertise}
        playsInline
        poster={poster}
      />

      <BufferingIndicator className={style.buffering} />

      {isBreak && renderBreak && <div className={style.break}>{renderBreak(handleBreakEnd)}</div>}

      <PlayButton
        className={style.big_play}
        render={(props) => (
          <button {...props}>
            <IconPlay size="30" type="play" />
          </button>
        )}
      />

      <VolumeIndicator.Root className={style.volume_indicator} aria-hidden="true">
        <VolumeIndicator.Fill className={style.volume_indicator_fill}>
          <VolumeIndicator.Value />
        </VolumeIndicator.Fill>
      </VolumeIndicator.Root>

      <StatusIndicator.Root actions={['togglePaused']} className={style.pause_indicator} aria-hidden="true">
        <IconPlay size="30" type="play" />
      </StatusIndicator.Root>

      <SeekIndicator.Root className={style.seek_indicator} aria-hidden="true">
        <SeekIndicator.Value />
      </SeekIndicator.Root>

      <Controls.Root>
        <Controls.Content className={style.content}>
          <TimeSlider.Root orientation={sliderOrientation} className={style.time_slider} style={isRotate ? sliderStyle : undefined}>
            <TimeSlider.Track className={style.track}>
              <TimeSlider.Buffer className={style.buffer} />
              <TimeSlider.Fill className={style.fill} />
            </TimeSlider.Track>
            <TimeSlider.Thumb className={style.thumb} />
            <TimeSlider.Preview className={style.preview}>
              {thumbnails.length > 0 && (
                <Slider.Thumbnail.Root thumbnails={thumbnails} className={style.thumbnail}>
                  <Slider.Thumbnail.Image crossOrigin="anonymous" />
                </Slider.Thumbnail.Root>
              )}
              <TimeSlider.Value type="pointer" className={style.pointer_time} />
            </TimeSlider.Preview>
          </TimeSlider.Root>

          <Tooltip.Provider>
            <Controls.Group className={style.row}>
              <VideoButtonTooltip>
                <PlayButton
                  className={style.play}
                  render={(props, state) => (
                    <button {...props}>
                      <IconPlay size="26" type={state.paused || state.ended ? 'play' : 'pause'} className={style.play_icon} />
                    </button>
                  )}
                />
              </VideoButtonTooltip>
              {hasTracks && (
                <>
                  <VideoButtonTooltip label={prevLabel}>
                    <button type="button" className={style.button} aria-label={prevLabel} disabled={!prev} onClick={prev && handleSelect(prev)}>
                      <IconSkipTrack size="24" type="prev" isFill className={style.track_icon} />
                    </button>
                  </VideoButtonTooltip>
                  <VideoButtonTooltip label={nextLabel}>
                    <button type="button" className={style.button} aria-label={nextLabel} disabled={!next} onClick={next && handleSelect(next)}>
                      <IconSkipTrack size="24" type="next" isFill className={style.track_icon} />
                    </button>
                  </VideoButtonTooltip>
                </>
              )}
              <div className={style.volume}>
                <VideoButtonTooltip>
                  <MuteButton
                    className={style.button}
                    render={(props, state) => (
                      <button {...props}>
                        {state.volumeLevel === 'off' && <VolumeOffIcon className={style.lib_icon} />}
                        {(state.volumeLevel === 'low' || state.volumeLevel === 'medium') && <VolumeLowIcon className={style.lib_icon} />}
                        {state.volumeLevel === 'high' && <VolumeHighIcon className={style.lib_icon} />}
                      </button>
                    )}
                  />
                </VideoButtonTooltip>
                <VolumeSlider.Root orientation={sliderOrientation} className={style.volume_slider}>
                  <VolumeSlider.Track className={style.volume_track}>
                    <VolumeSlider.Fill className={style.volume_fill} />
                  </VolumeSlider.Track>
                </VolumeSlider.Root>
              </div>
              <span className={style.time}>
                <Time.Value type="current" />
                <span>/</span>
                <Time.Value type="duration" />
              </span>
              <span className={style.spacer} />
              <VideoButtonTooltip>
                <AirPlayButton
                  className={cx(style.button, style.optional)}
                  render={(props, state) => (
                    <button {...props}>{state.state === 'connected' ? <AirPlayExitIcon className={style.lib_icon} /> : <AirPlayEnterIcon className={style.lib_icon} />}</button>
                  )}
                />
              </VideoButtonTooltip>
              <VideoSettingsMenu />
              <VideoButtonTooltip>
                <PiPButton
                  className={cx(style.button, style.optional)}
                  render={(props, state) => <button {...props}>{state.pip ? <PipExitIcon className={style.lib_icon} /> : <PipEnterIcon className={cx(style.lib_icon, style.pip_icon)} />}</button>}
                />
              </VideoButtonTooltip>
              {onTheater && (
                <VideoButtonTooltip label={isTheater ? t('video.theaterExit') : t('video.theater')} shortcut="T">
                  <button type="button" className={cx(style.button, style.optional)} aria-label={isTheater ? t('video.theaterExit') : t('video.theater')} onClick={onTheater}>
                    <IconTheater size="20" />
                  </button>
                </VideoButtonTooltip>
              )}
              <VideoButtonTooltip label={fullLabel} shortcut={isAdvertise ? undefined : 'F'}>
                <button type="button" className={style.button} aria-label={fullLabel} onClick={handleFull}>
                  <IconFullscreen size="16" weight="bold" type={isFull ? 'exit' : 'enter'} className={style.fullscreen} />
                </button>
              </VideoButtonTooltip>
            </Controls.Group>
          </Tooltip.Provider>
        </Controls.Content>
      </Controls.Root>

      {!isAdvertise && (
        <>
          <Hotkey keys="Space" action="togglePaused" />
          <Hotkey keys="k" action="togglePaused" />
          <Hotkey keys="ArrowLeft" action="seekStep" value={-SKIP_SECONDS} />
          <Hotkey keys="j" action="seekStep" value={-SKIP_SECONDS} />
          <Hotkey keys="ArrowRight" action="seekStep" value={SKIP_SECONDS} />
          <Hotkey keys="l" action="seekStep" value={SKIP_SECONDS} />
          <Hotkey keys="ArrowUp" action="volumeStep" value={0.1} />
          <Hotkey keys="ArrowDown" action="volumeStep" value={-0.1} />
          <Hotkey keys="m" action="toggleMuted" />
          <Hotkey keys="i" action="togglePictureInPicture" />
        </>
      )}

      <Gesture type="tap" action="togglePaused" pointer="mouse" />
      <Gesture type="tap" action="toggleControls" pointer="touch" />
      {!isRotate && (
        <>
          <Gesture type="doubletap" action="seekStep" value={-SKIP_SECONDS} region="left" />
          <Gesture type="doubletap" action="seekStep" value={SKIP_SECONDS} region="right" />
        </>
      )}

      <ErrorDialog.Root>
        <ErrorDialog.Popup className={style.error}>
          <ErrorDialog.Title />
          <ErrorDialog.Description />
        </ErrorDialog.Popup>
      </ErrorDialog.Root>
    </Container>
  )
}
