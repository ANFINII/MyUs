import { useTranslation } from 'react-i18next'
import { Advertise } from 'types/internal/advertise'
import { postAdvertiseRead } from 'api/internal/advertise'
import cx from 'utils/functions/cx'
import { isHttpsUrl } from 'utils/functions/validation'
import Button from 'components/parts/Button'
import ExImage from 'components/parts/ExImage'
import IconCross from 'components/parts/Icon/Cross'
import IconExpand from 'components/parts/Icon/Expand'
import style from './Large.module.scss'

interface Props {
  item: Advertise
  name: string
  label: string
  isOpen: boolean
  isAutoPlay: boolean
  onToggle: () => void
}

export default function AdvertiseLargeCard(props: Props): React.JSX.Element {
  const { item, name, label, isOpen, isAutoPlay, onToggle } = props
  const { ulid, url, title, image, video } = item

  const { t } = useTranslation()

  const href = isHttpsUrl(url) ? url : undefined

  const handleRead = () => postAdvertiseRead(ulid)

  const handleDetail = () => {
    if (!href) return
    handleRead()
    window.open(href, '_blank', 'noopener,noreferrer')
  }

  const text = (
    <div className={style.text}>
      <span title={title} className={style.title}>
        {title}
      </span>
      {name !== '' && <span className={style.name}>{name}</span>}
    </div>
  )

  return (
    <article className={style.large}>
      <div className={style.header}>
        <span className={style.label}>{label}</span>
        <button type="button" aria-label={isOpen ? t('advertise.close') : t('advertise.expand')} title={isOpen ? t('advertise.close') : t('advertise.expand')} className={style.toggle} onClick={onToggle}>
          {isOpen ? <IconCross size="20" type="large" /> : <IconExpand size="20" />}
        </button>
      </div>
      {isOpen && (
        <div className={style.media}>
          {video ? <video src={video} poster={image} preload="metadata" autoPlay={isAutoPlay} muted controls playsInline className={style.image} /> : <ExImage src={image} className={style.image} />}
        </div>
      )}
      {isOpen ? (
        <div className={style.footer}>
          {text}
          <Button color="blue" name={t('advertise.detail')} disabled={!href} className={style.detail} onClick={handleDetail} />
        </div>
      ) : (
        <a href={href} target="_blank" rel="noopener noreferrer" className={cx(style.footer, style.compact)} onClick={handleRead}>
          <ExImage src={image} className={style.thumbnail} />
          {text}
        </a>
      )}
    </article>
  )
}
