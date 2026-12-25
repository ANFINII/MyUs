import { SyntheticEvent, useRef, useState } from 'react'
import { VideoOut } from 'api/schema/media'
import cx from 'utils/functions/cx'
import { formatTime } from 'utils/functions/datetime'
import style from './Thumbnail.module.scss'
import CardMediaLabels from '../../Labels'

interface Props {
  item: VideoOut
  isSide?: boolean
  isShort?: boolean
  onClick?: () => void
}

export default function VideoThumbnail(props: Props): React.JSX.Element {
  const { item, isSide = false, isShort = false, onClick } = props
  const { thumbnail, convert } = item

  const videoRef = useRef<HTMLVideoElement>(null)
  const [duration, setDuration] = useState<number>(0)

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
    <div className={cx(style.thumbnail_box, isSide && style.side, isShort && style.short)} onClick={onClick} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
      <video ref={videoRef} src={convert} poster={thumbnail} muted loop playsInline preload="none" className={style.video} onLoadedMetadata={handleLoadedMetadata} />
      {duration > 0 && <span className={style.duration}>{formatTime(duration)}</span>}
      <CardMediaLabels isLimited={item.isLimited} />
    </div>
  )
}
