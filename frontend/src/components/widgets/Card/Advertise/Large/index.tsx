import { Suspense, lazy } from 'react'
import { useTranslation } from 'react-i18next'
import { postAdvertiseView } from 'api/internal/advertise'
import { AdvertiseOut } from 'api/schema/advertise'
import { isHttpsUrl } from 'utils/functions/validation'
import AvatarLink from 'components/parts/Avatar/Link'
import Button from 'components/parts/Button'
import ButtonExpand from 'components/parts/Button/Expand'
import ExImage from 'components/parts/ExImage'
import AdvertiseFrame from 'components/widgets/Card/Advertise/Frame'
import AdvertiseLabel from 'components/widgets/Card/Advertise/Label'
import AdvertiseMeta from 'components/widgets/Card/Advertise/Meta'
import CardRow from 'components/widgets/Card/Row'
import CardThumbnail from 'components/widgets/Card/Thumbnail'
import CardTitle from 'components/widgets/Card/Title'
import style from './Large.module.scss'

const VideoPlayer = lazy(() => import('components/widgets/Video'))

interface Props {
  item: AdvertiseOut
  name: string
  label: string
  color: 'orange' | 'green'
  isOpen: boolean
  isAutoPlay: boolean
  onToggle: () => void
}

export default function AdvertiseLargeCard(props: Props): React.JSX.Element {
  const { item, name, label, color, isOpen, isAutoPlay, onToggle } = props
  const { ulid, title, url, image, video, viewCount, author } = item

  const { t } = useTranslation()

  const href = isHttpsUrl(url) ? url : undefined

  const handleView = () => postAdvertiseView(ulid)

  const handleDetail = () => {
    if (!href) return
    handleView()
    window.open(href, '_blank', 'noopener,noreferrer')
  }

  const meta = <AdvertiseMeta name={name} viewCount={viewCount} className={style.meta} />

  return (
    <AdvertiseFrame className={style.large}>
      <div className={style.header}>
        <AdvertiseLabel label={label} color={color} />
        <ButtonExpand title={isOpen ? t('action.collapse') : t('action.expand')} size="s" isExpand={isOpen} onClick={onToggle} />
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
          <div className={style.owner}>
            {author && <AvatarLink src={author.avatar} ulid={author.ulid} title={author.nickname} className={style.avatar} />}
            <div className={style.text}>
              <CardTitle title={title} />
              <div className={style.bottom}>
                {meta}
                <Button color="blue" name={t('advertise.detail')} disabled={!href} className={style.detail} onClick={handleDetail} />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <a href={href} target="_blank" rel="noopener noreferrer" className={style.compact} onClick={handleView}>
          <CardRow thumbnail={<CardThumbnail image={image} className={style.thumbnail} />}>
            <div className={style.text}>
              <CardTitle title={title} lines={3} />
              {meta}
            </div>
          </CardRow>
        </a>
      )}
    </AdvertiseFrame>
  )
}
