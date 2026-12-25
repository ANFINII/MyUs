import { VideoOut } from 'api/schema/media'
import { MediaType, VideoType } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { videoPath } from 'utils/functions/media/video'
import { useRouter } from 'components/hooks/useRouter'
import Card from 'components/parts/Card'
import WatchLaterAdd from 'components/widgets/WatchLaterAdd'
import VideoThumbnail from './Thumbnail'
import style from './Video.module.scss'
import CardMediaContent from '../Content'

interface Props {
  item: VideoOut
  isWatchLater?: boolean
}

export default function VideoCard(props: Props): React.JSX.Element {
  const { item, isWatchLater = false } = props
  const { ulid } = item

  const router = useRouter()

  const href = videoPath(ulid, item.type)
  const handleClick = () => router.push(href)

  return (
    <Card className={cx(style.card, item.type === VideoType.Short && style.short)}>
      <VideoThumbnail item={item} isShort={item.type === VideoType.Short} onClick={handleClick} />
      <WatchLaterAdd videoUlid={ulid} isWatchLater={isWatchLater} className={style.watch_later_add} />
      <CardMediaContent mediaType={MediaType.Video} href={href} media={item} />
    </Card>
  )
}
