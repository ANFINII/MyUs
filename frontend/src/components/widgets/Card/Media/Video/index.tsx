import { VideoOut } from 'api/schema/media'
import { MediaType } from 'utils/constants/enum'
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

  const handleClick = () => router.push(`/media/video/${ulid}`)

  return (
    <Card className={style.card}>
      <VideoThumbnail item={item} onClick={handleClick} />
      <WatchLaterAdd videoUlid={ulid} isWatchLater={isWatchLater} className={style.watch_later_add} />
      <CardMediaContent mediaType={MediaType.Video} href={`/media/video/${ulid}`} media={item} />
    </Card>
  )
}
