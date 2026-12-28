import { useSuspenseQuery } from '@tanstack/react-query'
import { channelsQuery, manageVideosQuery } from 'lib/query/options'
import { meParams, meVideoTypeParam, pageParams } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import ManageVideos from './view'

export default function ManageVideosPage(): React.JSX.Element {
  const router = useRouter()
  const { search, page, limit, offset } = pageParams(router.query)

  const { data: channels } = useSuspenseQuery(channelsQuery())
  const channel = String(router.query.channel ?? '') || channels[0]?.ulid
  const type = meVideoTypeParam(router.query)
  const filters = meParams(router.query)
  const params = { search, channel, limit, offset, type, ...filters }
  const { data } = useSuspenseQuery(manageVideosQuery(params))

  return <ManageVideos key={JSON.stringify(params)} channels={channels} data={data} page={page} />
}
