import { useQuery } from '@tanstack/react-query'
import { mediaLinkQuery } from 'lib/query/options'
import { MediaType } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import cx from 'utils/functions/cx'
import { MediaLinkItem } from 'utils/functions/media/common'
import ExImage from 'components/parts/ExImage'
import Link from 'components/parts/Link'
import MediaTypeIcon from 'components/widgets/Media/TypeIcon'
import style from './MediaLink.module.scss'

interface Props {
  item: MediaLinkItem
}

export default function MediaLink(props: Props): React.JSX.Element {
  const { item } = props
  const { href, mediaType, ulid } = item

  const { data } = useQuery(mediaLinkQuery(mediaType, ulid))

  if (!data) return <a href={href} className={style.fallback}>{href}</a>

  const isPlayable = mediaType === MediaType.Video || mediaType === MediaType.Audio
  const isCover = mediaType === MediaType.Video || mediaType === MediaType.Blog || mediaType === MediaType.Picture

  return (
    <Link href={`/media/${mediaPathMap[mediaType]}/${ulid}`} className={style.media_link}>
      <span className={cx(style.thumb, !data.thumbnail && style.none, isCover && style.cover)}>
        {data.thumbnail ? (
          <>
            <ExImage src={data.thumbnail} className={style.bg} />
            <ExImage src={data.thumbnail} className={style.image} />
          </>
        ) : (
          <MediaTypeIcon mediaType={mediaType} size="28" />
        )}
        {isPlayable && <span className={style.play} />}
      </span>
      <span className={style.body}>
        <span className={style.media_type}>{mediaType}</span>
        <span className={style.title}>{data.title}</span>
        <span className={style.channel}>{data.channelName}</span>
      </span>
    </Link>
  )
}
