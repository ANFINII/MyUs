import { MouseEvent, SyntheticEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { postAdvertiseView } from 'api/internal/advertise'
import { AdvertiseOut } from 'api/schema/advertise'
import { isHttpsUrl } from 'utils/functions/validation'
import AdvertiseLabel from 'components/widgets/Card/Advertise/Label'
import style from './AdvertiseVideo.module.scss'

const SKIP_SECONDS = 5

interface Props {
  item: AdvertiseOut
  onEnd: () => void
}

export default function AdvertiseVideo(props: Props): React.JSX.Element {
  const { item, onEnd } = props
  const { ulid, title, url, image, video } = item

  const { t } = useTranslation()
  const [remain, setRemain] = useState<number>(SKIP_SECONDS)
  const [isMuted, setIsMuted] = useState<boolean>(false)
  const startedRef = useRef<boolean>(false)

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

  const handleTime = (e: SyntheticEvent<HTMLVideoElement>) => setRemain(Math.max(SKIP_SECONDS - Math.floor(e.currentTarget.currentTime), 0))
  const handlePlay = (e: MouseEvent<HTMLVideoElement>) => e.currentTarget.paused && e.currentTarget.play()
  const handleMute = () => setIsMuted(!isMuted)
  const handleView = () => postAdvertiseView(ulid)

  return (
    <div className={style.advertise}>
      <video src={video} poster={image} muted={isMuted} playsInline className={style.video} onCanPlay={handleCanPlay} onClick={handlePlay} onTimeUpdate={handleTime} onEnded={onEnd} onError={onEnd} />
      <AdvertiseLabel label={t('advertise.globalLabel')} color="orange" className={style.badge} />
      <a href={isHttpsUrl(url) ? url : undefined} target="_blank" rel="noopener noreferrer" className={style.link} onClick={handleView}>
        {title}
      </a>
      <button type="button" className={style.mute} onClick={handleMute}>
        {isMuted ? t('advertise.unmute') : t('advertise.mute')}
      </button>
      {remain > 0 ? (
        <span className={style.wait}>{t('advertise.skipIn', { count: remain })}</span>
      ) : (
        <button type="button" className={style.skip} onClick={onEnd}>
          {t('advertise.skip')}
        </button>
      )}
    </div>
  )
}
