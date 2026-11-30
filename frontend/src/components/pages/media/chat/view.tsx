import { ChatListOut } from 'types/internal/media/output'
import { MediaSort } from 'utils/constants/enum'
import ChatCard from 'components/widgets/Card/Media/Chat'
import MediaList from '../_container/List'

interface Props {
  data: ChatListOut
  sort: MediaSort
  page: number
}

export default function Chats(props: Props): React.JSX.Element {
  const { data, sort, page } = props

  return <MediaList title="Chat" data={data} sort={sort} page={page} Content={ChatCard} />
}
