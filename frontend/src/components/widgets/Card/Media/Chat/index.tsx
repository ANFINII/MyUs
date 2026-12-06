import { ChatOut } from 'api/schema/media'
import { MediaType } from 'utils/constants/enum'
import Card from 'components/parts/Card'
import CardMediaContent from '../Content'
import style from './Chat.module.scss'

interface Props {
  item: ChatOut
}

export default function ChatCard(props: Props): React.JSX.Element {
  const { item } = props
  const { ulid } = item

  return (
    <Card className={style.card}>
      <CardMediaContent mediaType={MediaType.Chat} href={`/media/chat/${ulid}`} media={item} />
    </Card>
  )
}
