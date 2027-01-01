import { useState } from 'react'
import { AudioOut } from 'api/schema/media'
import cx from 'utils/functions/cx'
import { formatTime } from 'utils/functions/datetime'
import { useAudioPlayer } from 'components/hooks/useAudioPlayer'
import { useRouter } from 'components/hooks/useRouter'
import ExImage from 'components/parts/ExImage'
import style from './Jacket.module.scss'
import CardMediaLabels from '../../Labels'

interface Props {
  item: AudioOut
  items: AudioOut[]
  isSide?: boolean
}

export default function AudioJacket(props: Props): React.JSX.Element {
  const { item, items, isSide = false } = props
  const { ulid, thumbnail, audio, channel } = item

  const router = useRouter()
  const { current, play, toggle } = useAudioPlayer()
  const [duration, setDuration] = useState<number>(0)

  const isCurrent = current?.ulid === ulid
  const isLocked = item.isLimited && audio === ''
  const size = isSide ? '108' : '176'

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
    <div className={cx(style.jacket, isSide && style.side, isCurrent && style.current, isLocked && style.locked)} onMouseEnter={handleDuration} onClick={isLocked ? undefined : handlePlay}>
      <ExImage src={thumbnail || channel.avatar} width={size} height={size} className={style.thumbnail} />
      {!isLocked && <span className={style.play} />}
      {duration > 0 && <span className={style.duration}>{formatTime(duration)}</span>}
      <CardMediaLabels isLimited={item.isLimited} publishedAt={item.publishedAt} />
    </div>
  )
}
