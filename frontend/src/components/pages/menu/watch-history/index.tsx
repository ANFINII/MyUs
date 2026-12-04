import { useSuspenseQuery } from '@tanstack/react-query'
import { watchHistoryQuery } from 'lib/query/options'
import { watchHistoryParams } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import WatchHistory from './view'

export default function WatchHistoryPage(): React.JSX.Element {
  const router = useRouter()
  const params = watchHistoryParams(router.query)
  const { data } = useSuspenseQuery(watchHistoryQuery(params))

  return <WatchHistory data={data} params={params} />
}
