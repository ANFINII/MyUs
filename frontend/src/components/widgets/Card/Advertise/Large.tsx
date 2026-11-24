import { useTranslation } from 'react-i18next'
import { Advertise } from 'types/internal/advertise'
import { postAdvertiseRead } from 'api/internal/advertise'
import { isHttpsUrl } from 'utils/functions/validation'
import ExImage from 'components/parts/ExImage'
import IconCross from 'components/parts/Icon/Cross'
import style from './Large.module.scss'

interface Props {
  item: Advertise
  name: string
  label: string
  onClose: () => void
}

export default function AdvertiseLargeCard(props: Props): React.JSX.Element {
  const { item, name, label, onClose } = props
  const { ulid, url, title, image, video } = item

  const { t } = useTranslation()

  const href = isHttpsUrl(url) ? url : undefined

  const handleRead = () => postAdvertiseRead(ulid)

  return (
    <article className={style.large}>
      <div className={style.header}>
        <span className={style.label}>{label}</span>
        <button type="button" className={style.close} onClick={onClose}>
          {t('advertise.close')}
          <IconCross size="14" />
        </button>
      </div>
      <a href={href} target="_blank" rel="noopener noreferrer" className={style.media} onClick={handleRead}>
        {video ? <video src={video} poster={image} preload="metadata" muted playsInline className={style.image} /> : <ExImage src={image} className={style.image} />}
      </a>
      <div className={style.footer}>
        <div className={style.text}>
          <span title={title} className={style.title}>
            {title}
          </span>
          {name !== '' && <span className={style.name}>{name}</span>}
        </div>
        <a href={href} target="_blank" rel="noopener noreferrer" className={style.detail} onClick={handleRead}>
          {t('advertise.detail')}
        </a>
      </div>
    </article>
  )
}
