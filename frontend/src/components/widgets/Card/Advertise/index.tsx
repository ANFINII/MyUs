import { AdvertiseOut } from 'types/internal/advertise'
import { postAdvertiseView } from 'api/internal/advertise'
import cx from 'utils/functions/cx'
import { formatCount } from 'utils/functions/media/common'
import { isHttpsUrl } from 'utils/functions/validation'
import ExImage from 'components/parts/ExImage'
import IconCaret from 'components/parts/Icon/Caret'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import style from './Advertise.module.scss'

interface Props {
  item: AdvertiseOut
  name?: string
  label?: string
}

export default function AdvertiseCard(props: Props): React.JSX.Element {
  const { item, name = '', label = '' } = props
  const { ulid, url, title, image, video, viewCount } = item

  const handleView = () => postAdvertiseView(ulid)

  return (
    <article className={cx(style.card, label !== '' && style.framed)}>
      {label !== '' && <span className={style.label}>{label}</span>}
      <a href={isHttpsUrl(url) ? url : undefined} target="_blank" rel="noopener noreferrer" className={style.link} onClick={handleView}>
        <HStack gap="4">
          {video ? (
            <video src={video} poster={image} width="192" height="108" preload="metadata" muted className={style.thumbnail} />
          ) : (
            <ExImage src={image} width="192" height="108" className={style.thumbnail} />
          )}
          <VStack gap="2" className={style.content}>
            <div title={title} className={style.title}>
              {title}
            </div>
            {name !== '' && <div className={style.name}>{name}</div>}
            <div className={style.font}>
              <IconCaret size="14" className={style.margin} />
              {formatCount(viewCount)}
            </div>
          </VStack>
        </HStack>
      </a>
    </article>
  )
}
