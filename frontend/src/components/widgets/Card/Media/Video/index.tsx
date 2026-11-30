import { useRef } from 'react'
import { Video } from 'types/internal/media/output'
import { useRouter } from 'components/hooks/useRouter'
import Card from 'components/parts/Card'
import WatchLaterAdd from 'components/widgets/WatchLaterAdd'
import style from './Video.module.scss'
import CardMediaContent from '../Content'

interface Props {
  item: Video
  isWatchLater?: boolean
}

export default function VideoCard(props: Props): React.JSX.Element {
  const { item, isWatchLater = false } = props
  const { ulid, image, convert } = item

  const router = useRouter()
  const videoRef = useRef<HTMLVideoElement>(null)

  const handleClick = () => router.push(`/media/video/${ulid}`)

  const handleMouseEnter = () => {
    videoRef.current?.play().catch(() => {})
  }

  const handleMouseLeave = () => {
    videoRef.current?.load()
  }

  return (
    <Card className={style.card}>
      <div onClick={handleClick} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
        <video ref={videoRef} src={convert} poster={image} muted loop playsInline preload="none" className={style.video} />
      </div>
      <WatchLaterAdd videoUlid={ulid} isWatchLater={isWatchLater} className={style.watch_later_add} />
      <CardMediaContent href={`/media/video/${ulid}`} media={item} />
    </Card>
  )
}
