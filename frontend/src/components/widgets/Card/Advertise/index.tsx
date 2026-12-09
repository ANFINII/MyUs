import { postAdvertiseView } from 'api/internal/advertise'
import { AdvertiseOut } from 'api/schema/advertise'
import cx from 'utils/functions/cx'
import { isHttpsUrl } from 'utils/functions/validation'
import AdvertiseFrame from 'components/widgets/Card/Advertise/Frame'
import AdvertiseLabel from 'components/widgets/Card/Advertise/Label'
import AdvertiseMeta from 'components/widgets/Card/Advertise/Meta'
import CardRow from 'components/widgets/Card/Row'
import CardThumbnail from 'components/widgets/Card/Thumbnail'
import CardTitle from 'components/widgets/Card/Title'
import style from './Advertise.module.scss'

interface Props {
  item: AdvertiseOut
  name?: string
  label?: string
}

export default function AdvertiseCard(props: Props): React.JSX.Element {
  const { item, name = '', label = '' } = props
  const { ulid, title, url, image, video, viewCount } = item

  const isFramed = label !== ''

  const handleView = () => postAdvertiseView(ulid)

  return (
    <AdvertiseFrame isFramed={isFramed} className={cx(style.card, isFramed && style.framed)}>
      {isFramed && <AdvertiseLabel label={label} className={style.label} />}
      <a href={isHttpsUrl(url) ? url : undefined} target="_blank" rel="noopener noreferrer" className={style.link} onClick={handleView}>
        <CardRow thumbnail={<CardThumbnail image={image} video={video} />}>
          <div className={style.content}>
            <CardTitle title={title} lines={3} />
            <AdvertiseMeta name={name} viewCount={viewCount} className={style.meta} />
          </div>
        </CardRow>
      </a>
    </AdvertiseFrame>
  )
}
