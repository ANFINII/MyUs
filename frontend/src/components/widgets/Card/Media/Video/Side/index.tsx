import { VideoOut } from 'api/schema/media'
import { useRouter } from 'components/hooks/useRouter'
import MediaSide from 'components/widgets/Media/Side'
import WatchLaterAdd from 'components/widgets/WatchLaterAdd'
import style from './Side.module.scss'
import VideoThumbnail from '../Thumbnail'

interface Props {
  item: VideoOut
}

export default function VideoSide(props: Props): React.JSX.Element {
  const { item } = props
  const { ulid, thumbnail } = item

  const router = useRouter()
  const href = `/media/video/${ulid}`

  const handleClick = () => router.push(href)

  const video = (
    <div className={style.video_box}>
      <VideoThumbnail item={item} isSide onClick={handleClick} />
      <WatchLaterAdd videoUlid={ulid} isWatchLater={false} className={style.watch_later_add} />
    </div>
  )

  return <MediaSide href={href} src={thumbnail} media={item} thumbnail={video} />
}
