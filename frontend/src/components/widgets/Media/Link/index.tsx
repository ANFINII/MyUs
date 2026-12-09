import { useQuery } from '@tanstack/react-query'
import { mediaLinkQuery } from 'lib/query/options'
import { MediaType } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import { assertUnexpected } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { MediaLinkItem } from 'utils/functions/media/common'
import ExImage from 'components/parts/ExImage'
import IconAudio from 'components/parts/Icon/Audio'
import IconBlog from 'components/parts/Icon/Blog'
import IconChat from 'components/parts/Icon/Chat'
import IconComic from 'components/parts/Icon/Comic'
import IconPicture from 'components/parts/Icon/Picture'
import IconVideo from 'components/parts/Icon/Video'
import Link from 'components/parts/Link'
import style from './MediaLink.module.scss'

interface Props {
  item: MediaLinkItem
}

const mediaIcon = (mediaType: MediaType): React.JSX.Element => {
  switch (mediaType) {
    case MediaType.Video:
      return <IconVideo size="28" />
    case MediaType.Audio:
      return <IconAudio size="28" />
    case MediaType.Blog:
      return <IconBlog size="28" />
    case MediaType.Comic:
      return <IconComic size="28" />
    case MediaType.Picture:
      return <IconPicture size="28" />
    case MediaType.Chat:
      return <IconChat size="28" />
    default:
      return assertUnexpected(mediaType)
  }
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
          mediaIcon(mediaType)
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
