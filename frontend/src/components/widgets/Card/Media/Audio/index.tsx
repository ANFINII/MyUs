import { useState } from 'react'
import { AudioOut } from 'api/schema/media'
import { MediaType } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { formatTime } from 'utils/functions/datetime'
import { useAudioPlayer } from 'components/hooks/useAudioPlayer'
import { useRouter } from 'components/hooks/useRouter'
import Card from 'components/parts/Card'
import ExImage from 'components/parts/ExImage'
import PlaylistAdd from 'components/widgets/PlaylistAdd'
import style from './Audio.module.scss'
import CardMediaContent from '../Content'
import CardMediaLabels from '../Labels'

interface Props {
  item: AudioOut
  items?: AudioOut[]
}

export default function AudioCard(props: Props): React.JSX.Element {
  const { item, items = [item] } = props
  const { ulid, thumbnail, audio, channel } = item

  const router = useRouter()
  const { current, play, toggle } = useAudioPlayer()
  const [duration, setDuration] = useState<number>(0)

  const isCurrent = current?.ulid === ulid
  const isLocked = item.isLimited && audio === ''

  const handleDuration = () => {
    if (duration > 0 || audio === '') return
    const element = document.createElement('audio')
    element.preload = 'metadata'
    element.onloadedmetadata = () => setDuration(isFinite(element.duration) ? element.duration : 0)
    element.src = audio
  }

  const handlePlay = () => {
    if (audio === '') return router.push(`/media/audio/${ulid}`)
    handleDuration()
    if (isCurrent) return toggle()
    play(
      items,
      Math.max(
        items.findIndex((m) => m.ulid === ulid),
        0,
      ),
    )
  }

  return (
    <Card className={style.card}>
      <div className={cx(style.thumbnail_box, isCurrent && style.current, isLocked && style.locked)} onMouseEnter={handleDuration} onClick={isLocked ? undefined : handlePlay}>
        <ExImage src={thumbnail || channel.avatar} width="176" height="176" className={style.thumbnail} />
        {!isLocked && <span className={style.play} />}
        {duration > 0 && <span className={style.duration}>{formatTime(duration)}</span>}
        <CardMediaLabels isLimited={item.isLimited} />
      </div>
      <PlaylistAdd audioUlid={ulid} className={style.playlist_add} />
      <CardMediaContent mediaType={MediaType.Audio} href={`/media/audio/${ulid}`} media={item} />
    </Card>
  )
}
