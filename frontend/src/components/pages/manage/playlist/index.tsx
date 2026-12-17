import { useSuspenseQuery } from '@tanstack/react-query'
import { playlistsQuery } from 'lib/query/options'
import ManagePlaylists from './view'

export default function ManagePlaylistsPage(): React.JSX.Element {
  const { data } = useSuspenseQuery(playlistsQuery())

  return <ManagePlaylists data={data} />
}
