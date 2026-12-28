import { useSuspenseQuery } from '@tanstack/react-query'
import { channelsQuery, manageBlogsQuery } from 'lib/query/options'
import { meParams, pageParams } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import ManageBlogs from './view'

export default function ManageBlogsPage(): React.JSX.Element {
  const router = useRouter()
  const { search, page, limit, offset } = pageParams(router.query)

  const { data: channels } = useSuspenseQuery(channelsQuery())
  const channel = String(router.query.channel ?? '') || channels[0]?.ulid
  const filters = meParams(router.query)
  const params = { search, channel, limit, offset, ...filters }
  const { data } = useSuspenseQuery(manageBlogsQuery(params))

  return <ManageBlogs key={JSON.stringify(params)} channels={channels} data={data} page={page} />
}
