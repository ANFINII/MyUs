import { Suspense, lazy } from 'react'
import { useTranslation } from 'react-i18next'
import { Advertise } from 'types/internal/advertise'
import { postAdvertiseRead } from 'api/internal/advertise'
import cx from 'utils/functions/cx'
import { isHttpsUrl } from 'utils/functions/validation'
import Button from 'components/parts/Button'
import ButtonClose from 'components/parts/Button/Close'
import ExImage from 'components/parts/ExImage'
import IconExpand from 'components/parts/Icon/Expand'
import style from './Large.module.scss'

const VideoPlayer = lazy(() => import('components/widgets/Video'))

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
        {isOpen ? (
          <ButtonClose title={t('advertise.close')} size="s" onClick={onToggle} />
        ) : (
          <button type="button" aria-label={t('advertise.expand')} title={t('advertise.expand')} className={style.expand} onClick={onToggle}>
            <IconExpand size="12" />
          </button>
        )}
      </div>
      {isOpen && (
        <div className={style.media}>
          {video ? (
            <Suspense fallback={<ExImage src={image} className={style.image} />}>
              <VideoPlayer src={video} poster={image} ulid={ulid} scene="" autoPlay={isAutoPlay} isAdvertise />
            </Suspense>
          ) : (
            <ExImage src={image} className={style.image} />
          )}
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
