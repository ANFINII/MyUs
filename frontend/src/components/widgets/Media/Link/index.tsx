import { useQuery } from '@tanstack/react-query'
import { mediaLinkQuery } from 'lib/query/options'
import { mediaPathMap } from 'utils/constants/map'
import { MediaLinkItem } from 'utils/functions/media/common'
import LinkCard from 'components/widgets/Link/Card'
import MediaTypeIcon from 'components/widgets/Media/TypeIcon'
import style from './MediaLink.module.scss'

interface Props {
  item: MediaLinkItem
  isLarge?: boolean
  onRemove?: () => void
}

export default function MediaLink(props: Props): React.JSX.Element {
  const { item, isLarge, onRemove } = props
  const { href, mediaType, ulid } = item

  const { data } = useQuery(mediaLinkQuery(mediaType, ulid))

  if (!data) return <a href={href} className={style.fallback}>{href}</a>

  return (
    <LinkCard
      href={`/media/${mediaPathMap[mediaType]}/${ulid}`}
      title={data.title}
      sub={data.channelName}
      badge={mediaType}
      thumbnail={data.thumbnail || undefined}
      icon={<MediaTypeIcon mediaType={mediaType} size="28" />}
      isLarge={isLarge}
      onRemove={onRemove}
    />
  )
}
