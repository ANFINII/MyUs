import { RefObject, SyntheticEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Container, PlayButton, Time, TimeSlider, VolumeSlider } from '@videojs/react'
import { HlsJsVideo } from '@videojs/react/media/hlsjs-video'
import { MediaType } from 'utils/constants/enum'
import { barColorMap } from 'utils/constants/map'
import cx from 'utils/functions/cx'
import { getVolume, saveVolume } from 'utils/functions/media/common'
import { playShort } from 'utils/functions/media/video'
import { useUser } from 'components/hooks/useUser'
import { useWatch } from 'components/hooks/useWatch'
import IconPlay from 'components/parts/Icon/Play'
import IconSound from 'components/parts/Icon/Sound'
import videoStyle from 'components/widgets/Video/Video.module.scss'
import { Player } from 'components/widgets/Video/player'
import style from '../Short.module.scss'

const BAR_HIDE_MS = 2000

interface Props {
  ulid: string
  src: string
  isMuted: boolean
  videoRef: RefObject<HTMLVideoElement | null>
  onMute: (isMuted: boolean) => void
  tracks: React.ReactNode
}

export default function ShortPlayer(props: Props): React.JSX.Element {
  const { ulid, src, isMuted, videoRef, onMute, tracks } = props

  const { t } = useTranslation()
  const { user } = useUser()
  const { handleWatchPlay, handleWatchPause, handleWatchTimeUpdate } = useWatch(MediaType.Video, ulid)
  const hideRef = useRef<number>(0)
  const [isBar, setIsBar] = useState<boolean>(false)

  const handleMute = () => onMute(!isMuted)
  const handleTimeUpdate = (e: SyntheticEvent<HTMLVideoElement>) => handleWatchTimeUpdate(e.currentTarget.currentTime, e.currentTarget.duration)

  const handleLoadedData = (e: SyntheticEvent<HTMLVideoElement>) => {
    e.currentTarget.volume = getVolume()
    playShort(e.currentTarget, onMute)
  }

  const handleVolumeChange = (e: SyntheticEvent<HTMLVideoElement>) => {
    saveVolume(e.currentTarget.volume)
    onMute(e.currentTarget.muted)
  }

  const handleShow = () => {
    window.clearTimeout(hideRef.current)
    setIsBar(true)
  }

  const handleHide = () => {
    window.clearTimeout(hideRef.current)
    hideRef.current = window.setTimeout(() => setIsBar(false), BAR_HIDE_MS)
  }

  const handlePlay = () => {
    const media = videoRef.current
    if (!media) return
    if (media.paused) playShort(media, onMute)
    else media.pause()
  }

  return (
    <Player>
      <Container
        className={cx(style.player, isBar && style.bar)}
        style={{ '--bar-color': barColorMap[user.barColor] } as React.CSSProperties}
        onPointerEnter={handleShow}
        onPointerMove={handleShow}
        onPointerLeave={handleHide}
      >
        <HlsJsVideo
          ref={videoRef}
          src={src}
          muted={isMuted}
          autoPlay
          loop
          playsInline
          preload="auto"
          className={style.video}
          onClick={handlePlay}
          onPlay={handleWatchPlay}
          onPause={handleWatchPause}
          onTimeUpdate={handleTimeUpdate}
          onLoadedData={handleLoadedData}
          onVolumeChange={handleVolumeChange}
        />
        <div className={style.controls}>
          <TimeSlider.Root className={videoStyle.time_slider}>
            <TimeSlider.Track className={videoStyle.track}>
              <TimeSlider.Buffer className={videoStyle.buffer} />
              <TimeSlider.Fill className={videoStyle.fill} />
            </TimeSlider.Track>
            <TimeSlider.Thumb className={videoStyle.thumb} />
          </TimeSlider.Root>
          <div className={style.row}>
            <PlayButton
              className={videoStyle.play}
              render={(props, state) => (
                <button {...props}>
                  <IconPlay size="26" type={state.paused || state.ended ? 'play' : 'pause'} className={videoStyle.play_icon} />
                </button>
              )}
            />
            {tracks}
            <div className={videoStyle.volume}>
              <button type="button" aria-label={isMuted ? t('advertise.unmute') : t('advertise.mute')} title={isMuted ? t('advertise.unmute') : t('advertise.mute')} className={videoStyle.button} onClick={handleMute}>
                <IconSound size="20" type={isMuted ? 'off' : 'on'} />
              </button>
              <VolumeSlider.Root className={videoStyle.volume_slider}>
                <VolumeSlider.Track className={videoStyle.volume_track}>
                  <VolumeSlider.Fill className={videoStyle.volume_fill} />
                </VolumeSlider.Track>
              </VolumeSlider.Root>
            </div>
            <span className={videoStyle.time}>
              <Time.Value type="current" />
              <span>/</span>
              <Time.Value type="duration" />
            </span>
          </div>
        </div>
      </Container>
    </Player>
  )
}
