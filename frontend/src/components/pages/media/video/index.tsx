import { useSuspenseQuery } from '@tanstack/react-query'
import { videosQuery } from 'lib/query/options'
import { mediaParams, pageParams, videoTypeParam } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import Videos from './view'

export default function VideosPage(): React.JSX.Element {
  const router = useRouter()
  const { page } = pageParams(router.query)
  const type = videoTypeParam(router.query)
  const params = { ...mediaParams(router.query), type }
  const { data } = useSuspenseQuery(videosQuery(params))

  return <Videos key={`${type}-${params.search}`} data={data} page={page} />
}
