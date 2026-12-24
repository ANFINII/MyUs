import { AudioOut } from 'api/schema/media'
import MediaSide from 'components/widgets/Media/Side'
import PlaylistAdd from 'components/widgets/PlaylistAdd'
import style from './Side.module.scss'
import AudioJacket from '../Jacket'

interface Props {
  item: AudioOut
  items: AudioOut[]
}

export default function AudioSide(props: Props): React.JSX.Element {
  const { item, items } = props
  const { ulid, thumbnail, channel } = item

  const jacket = (
    <div className={style.jacket_box}>
      <AudioJacket item={item} items={items} isSide />
      <PlaylistAdd audioUlid={ulid} className={style.playlist_add} />
    </div>
  )

  return <MediaSide href={`/media/audio/${ulid}`} src={thumbnail || channel.avatar} media={item} thumbnail={jacket} />
}
