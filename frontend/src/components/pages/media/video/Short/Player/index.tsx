import { RefObject, SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Container } from '@videojs/react'
import { HlsJsVideo } from '@videojs/react/media/hlsjs-video'
import { MediaType } from 'utils/constants/enum'
import { playShort } from 'utils/functions/media/video'
import { useWatch } from 'components/hooks/useWatch'
import IconSound from 'components/parts/Icon/Sound'
import { Player } from 'components/widgets/Video/player'
import style from '../Short.module.scss'

interface Props {
  ulid: string
  src: string
  poster: string
  isMuted: boolean
  videoRef: RefObject<HTMLVideoElement | null>
  onMute: (isMuted: boolean) => void
}

export default function ShortPlayer(props: Props): React.JSX.Element {
  const { ulid, src, poster, isMuted, videoRef, onMute } = props

  const { t } = useTranslation()
  const { handleWatchPlay, handleWatchPause, handleWatchTimeUpdate } = useWatch(MediaType.Video, ulid)

  const handleMute = () => onMute(!isMuted)
  const handleTimeUpdate = (e: SyntheticEvent<HTMLVideoElement>) => handleWatchTimeUpdate(e.currentTarget.currentTime, e.currentTarget.duration)

  const handleLoadedData = (e: SyntheticEvent<HTMLVideoElement>) => playShort(e.currentTarget, onMute)

  const handlePlay = () => {
    const media = videoRef.current
    if (!media) return
    if (media.paused) playShort(media, onMute)
    else media.pause()
  }

  return (
    <Player>
      <Container className={style.player}>
        <HlsJsVideo
          ref={videoRef}
          src={src}
          poster={poster}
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
        />
      </Container>
      <button type="button" title={isMuted ? t('advertise.unmute') : t('advertise.mute')} className={style.mute} onClick={handleMute}>
        <IconSound size="20" type={isMuted ? 'off' : 'on'} />
      </button>
    </Player>
  )
}
