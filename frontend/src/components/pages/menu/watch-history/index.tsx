import { useSuspenseQuery } from '@tanstack/react-query'
import { watchHistoryQuery } from 'lib/query/options'
import WatchHistory from './view'

export default function WatchHistoryPage(): React.JSX.Element {
  const { data } = useSuspenseQuery(watchHistoryQuery())

  return <WatchHistory data={data} />
}
