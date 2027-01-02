import { SyntheticEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { postAdvertiseLog, postAdvertiseView } from 'api/internal/advertise'
import { AdvertiseOut } from 'api/schema/advertise'
import { AdLogSource, AdLogType, MediaType } from 'utils/constants/enum'
import { isHttpsUrl } from 'utils/functions/validation'
import Avatar from 'components/parts/Avatar'
import Badge from 'components/parts/Badge'
import Button from 'components/parts/Button'
import IconPlay from 'components/parts/Icon/Play'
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
  const { ulid, title, url, image, video, author } = item

  const { t } = useTranslation()
  const [time, setTime] = useState<number>(0)
  const [duration, setDuration] = useState<number>(0)
  const [isPaused, setIsPaused] = useState<boolean>(false)
  const [isMuted, setIsMuted] = useState<boolean>(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const startedRef = useRef<boolean>(false)
  const playedRef = useRef<boolean>(false)

  const href = isHttpsUrl(url) ? url : undefined
  const isSkip = time >= SKIP_SECONDS
  const percent = duration > 0 ? (time / duration) * 100 : 0

  const handleMute = () => setIsMuted(!isMuted)
  const handlePlay = () => setIsPaused(false)
  const handlePause = (e: SyntheticEvent<HTMLVideoElement>) => setIsPaused(!e.currentTarget.ended)
  const handleDuration = (e: SyntheticEvent<HTMLVideoElement>) => setDuration(e.currentTarget.duration)
  const handleView = () => postAdvertiseView(ulid)
  const handleLog = (type: AdLogType) => postAdvertiseLog(ulid, { mediaType: MediaType.Video, mediaUlid, type, source: AdLogSource.Video })

  const handleToggle = () => {
    const element = videoRef.current
    if (!element) return
    if (!element.paused) return element.pause()
    element.play().catch(() => {})
  }

  const handlePlayed = () => {
    if (playedRef.current) return
    playedRef.current = true
    handleLog(AdLogType.Play)
  }

  const handleTime = (e: SyntheticEvent<HTMLVideoElement>) => {
    const current = e.currentTarget.currentTime
    setTime(current)
    if (current >= SKIP_SECONDS) handlePlayed()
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
      <video
        src={video}
        ref={videoRef}
        onCanPlay={handleCanPlay}
        onDurationChange={handleDuration}
        onEnded={handleEnded}
        onError={onEnd}
        onPause={handlePause}
        onPlay={handlePlay}
        onTimeUpdate={handleTime}
        className={style.video}
        muted={isMuted}
        playsInline
        poster={image}
      />
      <button type="button" className={style.screen} aria-label={isPaused ? t('player.play') : t('player.pause')} onClick={handleToggle}>
        {isPaused && (
          <span className={style.play}>
            <IconPlay size="30" type="play" />
          </span>
        )}
      </button>
      <Badge label={t('advertise.globalLabel')} color="dark" isClear className={style.badge} />
      <button type="button" className={style.mute} aria-label={isMuted ? t('advertise.unmute') : t('advertise.mute')} onClick={handleMute}>
        <IconSound size="20" type={isMuted ? 'off' : 'on'} />
      </button>
      {isPaused && (
        <div className={style.info}>
          {author && <Avatar src={author.avatar} title={author.nickname} size="40" className={style.avatar} />}
          <div className={style.text}>
            <p className={style.title}>{title}</p>
            {href && <p className={style.host}>{new URL(href).host}</p>}
          </div>
          <Button name={t('advertise.detail')} color="blue" className={style.detail} disabled={!href} onClick={handleDetail} />
        </div>
      )}
      {isSkip ? (
        <button type="button" className={style.skip} onClick={onEnd}>
          {t('advertise.skip')}
        </button>
      ) : (
        <span className={style.rest}>{t('advertise.skipRest', { count: Math.ceil(SKIP_SECONDS - time) })}</span>
      )}
      <div className={style.progress}>
        <div className={style.fill} style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}
