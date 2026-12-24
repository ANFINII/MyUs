import { SyntheticEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { postAdvertiseLog, postAdvertiseView } from 'api/internal/advertise'
import { AdvertiseOut } from 'api/schema/advertise'
import { AdLogSource, AdLogType, MediaType } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { isHttpsUrl } from 'utils/functions/validation'
import Badge from 'components/parts/Badge'
import IconSound from 'components/parts/Icon/Sound'
import style from './AdvertiseVideo.module.scss'

const SKIP_SECONDS = 5

interface Props {
  item: AdvertiseOut
  mediaUlid: string
  onEnd: () => void
}

export default function AdvertiseVideo(props: Props): React.JSX.Element {
  const { item, mediaUlid, onEnd } = props
  const { ulid, url, image, video } = item

  const { t } = useTranslation()
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [isSkip, setIsSkip] = useState<boolean>(false)
  const [isMuted, setIsMuted] = useState<boolean>(false)
  const startedRef = useRef<boolean>(false)
  const playedRef = useRef<boolean>(false)

  const href = isHttpsUrl(url) ? url : undefined
  const handleMute = () => setIsMuted(!isMuted)
  const handlePlaying = () => setIsPlaying(true)
  const handleWaiting = () => setIsPlaying(false)
  const handleView = () => postAdvertiseView(ulid)
  const handleLog = (type: AdLogType) => postAdvertiseLog(ulid, { mediaType: MediaType.Video, mediaUlid, type, source: AdLogSource.Video })

  const handlePlayed = () => {
    if (playedRef.current) return
    playedRef.current = true
    handleLog(AdLogType.Play)
  }

  const handleTime = (e: SyntheticEvent<HTMLVideoElement>) => {
    const isPlayed = e.currentTarget.currentTime >= SKIP_SECONDS
    setIsSkip(isPlayed)
    if (isPlayed) handlePlayed()
  }

  const handleEnded = () => {
    handlePlayed()
    onEnd()
  }

  const handleCanPlay = async (e: SyntheticEvent<HTMLVideoElement>) => {
    if (startedRef.current) return
    startedRef.current = true
    const element = e.currentTarget
    try {
      await element.play()
    } catch {
      element.muted = true
      setIsMuted(true)
      element.play()?.catch(() => {})
    }
  }

  const handleDetail = () => {
    if (!href) return
    handleView()
    handleLog(AdLogType.Click)
    window.open(href, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className={style.advertise}>
      <video src={video} poster={image} muted={isMuted} playsInline className={style.video} onCanPlay={handleCanPlay} onClick={handleDetail} onPlaying={handlePlaying} onWaiting={handleWaiting} onPause={handleWaiting} onTimeUpdate={handleTime} onEnded={handleEnded} onError={onEnd} />
      <Badge label={t('advertise.globalLabel')} color="dark" isClear className={style.badge} />
      <button type="button" className={style.mute} aria-label={isMuted ? t('advertise.unmute') : t('advertise.mute')} onClick={handleMute}>
        <IconSound size="20" type={isMuted ? 'off' : 'on'} />
      </button>
      {isSkip ? (
        <button type="button" className={style.skip} onClick={onEnd}>
          {t('advertise.skip')}
        </button>
      ) : (
        <div className={cx(style.progress, isPlaying && style.playing)} />
      )}
    </div>
  )
}
