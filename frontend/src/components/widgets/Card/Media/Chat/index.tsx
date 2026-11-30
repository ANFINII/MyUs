import { ChatOut } from 'types/internal/media/output'
import Card from 'components/parts/Card'
import style from './Chat.module.scss'
import CardMediaContent from '../Content'

interface Props {
  item: ChatOut
}

export default function ChatCard(props: Props): React.JSX.Element {
  const { item } = props
  const { ulid } = item

  return (
    <Card className={style.card}>
      <CardMediaContent href={`/media/chat/${ulid}`} media={item} />
    </Card>
  )
}
