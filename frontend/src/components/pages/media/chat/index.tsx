import { useSuspenseQuery } from '@tanstack/react-query'
import { chatsQuery } from 'lib/query/options'
import { mediaParams } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import Chats from './view'

export default function ChatsPage(): React.JSX.Element {
  const router = useRouter()
  const { search, sort, page, limit, offset } = mediaParams(router.query)
  const params = { search, sort, limit, offset }
  const { data } = useSuspenseQuery(chatsQuery(params))

  return <Chats data={data} sort={sort} page={page} />
}
