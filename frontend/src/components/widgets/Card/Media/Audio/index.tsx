import { AudioOut } from 'api/schema/media'
import { MediaType } from 'utils/constants/enum'
import Card from 'components/parts/Card'
import PlaylistAdd from 'components/widgets/PlaylistAdd'
import AudioJacket from './Jacket'
import style from './Audio.module.scss'
import CardMediaContent from '../Content'

interface Props {
  item: AudioOut
  items?: AudioOut[]
}

export default function AudioCard(props: Props): React.JSX.Element {
  const { item, items = [item] } = props
  const { ulid } = item

  return (
    <Card className={style.card}>
      <AudioJacket item={item} items={items} />
      <PlaylistAdd audioUlid={ulid} className={style.playlist_add} />
      <CardMediaContent mediaType={MediaType.Audio} href={`/media/audio/${ulid}`} media={item} />
    </Card>
  )
}
