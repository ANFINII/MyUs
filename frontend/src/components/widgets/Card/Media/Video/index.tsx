import { VideoOut } from 'api/schema/media'
import { MediaType, VideoType } from 'utils/constants/enum'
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

  const isShort = item.type === VideoType.Short
  const { search, sort, page } = router.query
  const href = videoPath(ulid, router.pathname === '/media/video' && isShort ? { search, sort, page } : undefined)
  const handleClick = () => router.push(href)

  return (
    <Card className={style.card}>
      <VideoThumbnail item={item} isShort={isShort} onClick={handleClick} />
      <WatchLaterAdd videoUlid={ulid} isWatchLater={isWatchLater} className={style.watch_later_add} />
      <CardMediaContent mediaType={MediaType.Video} href={href} media={item} />
    </Card>
  )
}
