import { useSuspenseQuery } from '@tanstack/react-query'
import { channelsQuery, manageVideosQuery } from 'lib/query/options'
import { pageParams, videoTypeParam } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import ManageVideos from './view'

export default function ManageVideosPage(): React.JSX.Element {
  const router = useRouter()
  const { search, page, limit, offset } = pageParams(router.query)

  const { data: channels } = useSuspenseQuery(channelsQuery())
  const channel = String(router.query.channel ?? '') || channels[0]?.ulid
  const type = videoTypeParam(router.query)
  const params = { search, channel, limit, offset, type }
  const { data } = useSuspenseQuery(manageVideosQuery(params))

  return <ManageVideos key={`${channel}-${type}-${search}-${page}`} channels={channels} data={data} page={page} />
}
