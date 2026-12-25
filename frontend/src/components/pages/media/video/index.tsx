import { useSuspenseQuery } from '@tanstack/react-query'
import { videosQuery } from 'lib/query/options'
import { mediaParams, videoTypeParam } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import Videos from './view'

export default function VideosPage(): React.JSX.Element {
  const router = useRouter()
  const { search, sort, page, limit, offset } = mediaParams(router.query)
  const type = videoTypeParam(router.query)
  const params = { search, sort, limit, offset, type }
  const { data } = useSuspenseQuery(videosQuery(params))
  const target = String(router.query.video ?? '')

  return <Videos key={`${type}-${search}`} data={data} type={type} sort={sort} page={page} target={target} />
}
