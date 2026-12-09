import { postAdvertiseView } from 'api/internal/advertise'
import { AdvertiseOut } from 'api/schema/advertise'
import cx from 'utils/functions/cx'
import { isHttpsUrl } from 'utils/functions/validation'
import CountStat from 'components/parts/Count/Stat'
import ExImage from 'components/parts/ExImage'
import HStack from 'components/parts/Stack/Horizontal'
import style from './Advertise.module.scss'

interface Props {
  item: AdvertiseOut
  name?: string
  label?: string
}

export default function AdvertiseCard(props: Props): React.JSX.Element {
  const { item, name = '', label = '' } = props
  const { ulid, title, url, image, video, viewCount } = item

  const handleView = () => postAdvertiseView(ulid)

  return (
    <article className={cx(style.card, label !== '' && style.framed)}>
      {label !== '' && <span className={style.label}>{label}</span>}
      <a href={isHttpsUrl(url) ? url : undefined} target="_blank" rel="noopener noreferrer" className={style.link} onClick={handleView}>
        <HStack gap="6" align="stretch">
          {video ? (
            <video src={video} poster={image} width="192" height="108" preload="metadata" muted className={style.thumbnail} />
          ) : (
            <ExImage src={image} width="192" height="108" className={style.thumbnail} />
          )}
          <div className={style.content}>
            <div title={title} className={style.title}>
              {title}
            </div>
            <div className={style.meta}>
              {name !== '' && <div className={style.name}>{name}</div>}
              <CountStat type="view" count={viewCount} />
            </div>
          </div>
        </HStack>
      </a>
    </article>
  )
}
