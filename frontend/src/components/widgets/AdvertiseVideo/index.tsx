import { SyntheticEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { postAdvertiseView } from 'api/internal/advertise'
import { AdvertiseOut } from 'api/schema/advertise'
import { isHttpsUrl } from 'utils/functions/validation'
import IconSound from 'components/parts/Icon/Sound'
import AdvertiseLabel from 'components/widgets/Card/Advertise/Label'
import style from './AdvertiseVideo.module.scss'

const SKIP_SECONDS = 5

interface Props {
  item: AdvertiseOut
  onEnd: () => void
}

export default function AdvertiseVideo(props: Props): React.JSX.Element {
  const { item, onEnd } = props
  const { ulid, url, image, video } = item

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
  const href = isHttpsUrl(url) ? url : undefined
  const handleMute = () => setIsMuted(!isMuted)
  const handleView = () => postAdvertiseView(ulid)
  const handleDetail = () => {
    if (!href) return
    handleView()
    window.open(href, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className={style.advertise}>
      <video src={video} poster={image} muted={isMuted} playsInline className={style.video} onCanPlay={handleCanPlay} onClick={handleDetail} onTimeUpdate={handleTime} onEnded={onEnd} onError={onEnd} />
      <AdvertiseLabel label={t('advertise.globalLabel')} color="orange" className={style.badge} />
      <button type="button" className={style.mute} aria-label={isMuted ? t('advertise.unmute') : t('advertise.mute')} onClick={handleMute}>
        <IconSound size="20" type={isMuted ? 'off' : 'on'} />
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
