import { useSuspenseQuery } from '@tanstack/react-query'
import { watchLaterVideosQuery } from 'lib/query/options'
import WatchLater from './view'

export default function WatchLaterPage(): React.JSX.Element {
  const { data } = useSuspenseQuery(watchLaterVideosQuery())

  return <WatchLater data={data} />
}
