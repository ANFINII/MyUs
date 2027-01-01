import { ChatListOut } from 'api/schema/media'
import ChatCard from 'components/widgets/Card/Media/Chat'
import MediaList from '../_container/List'

interface Props {
  data: ChatListOut
  page: number
}

export default function Chats(props: Props): React.JSX.Element {
  const { data, page } = props

  return <MediaList title="Chat" data={data} page={page} Content={ChatCard} />
}
