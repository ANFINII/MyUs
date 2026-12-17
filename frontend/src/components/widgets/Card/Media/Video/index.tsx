import { SyntheticEvent, useRef, useState } from 'react'
import { VideoOut } from 'api/schema/media'
import { MediaType } from 'utils/constants/enum'
import { formatTime } from 'utils/functions/datetime'
import { useRouter } from 'components/hooks/useRouter'
import Card from 'components/parts/Card'
import WatchLaterAdd from 'components/widgets/WatchLaterAdd'
import style from './Video.module.scss'
import CardMediaContent from '../Content'
import CardMediaLabels from '../Labels'

interface Props {
  item: VideoOut
  isWatchLater?: boolean
}

export default function VideoCard(props: Props): React.JSX.Element {
  const { item, isWatchLater = false } = props
  const { ulid, thumbnail, convert } = item

  const router = useRouter()
  const videoRef = useRef<HTMLVideoElement>(null)
  const [duration, setDuration] = useState<number>(0)

  const handleClick = () => router.push(`/media/video/${ulid}`)

  const handleLoadedMetadata = (e: SyntheticEvent<HTMLVideoElement>) => {
    const media = e.currentTarget
    if (duration > 0 || !isFinite(media.duration)) return
    setDuration(media.duration)
  }

  const handleMouseEnter = () => {
    videoRef.current?.play().catch(() => {})
  }

  const handleMouseLeave = () => {
    videoRef.current?.load()
  }

  return (
    <Card className={style.card}>
      <div className={style.thumbnail_box} onClick={handleClick} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
        <video ref={videoRef} src={convert} poster={thumbnail} muted loop playsInline preload="none" className={style.video} onLoadedMetadata={handleLoadedMetadata} />
        {duration > 0 && <span className={style.duration}>{formatTime(duration)}</span>}
        <CardMediaLabels isLimited={item.isLimited} />
      </div>
      <WatchLaterAdd videoUlid={ulid} isWatchLater={isWatchLater} className={style.watch_later_add} />
      <CardMediaContent mediaType={MediaType.Video} href={`/media/video/${ulid}`} media={item} />
    </Card>
  )
}
