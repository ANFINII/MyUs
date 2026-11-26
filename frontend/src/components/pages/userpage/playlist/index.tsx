import { useSuspenseQuery } from '@tanstack/react-query'
import { playlistQuery } from 'lib/query/options'
import { useRouter } from 'components/hooks/useRouter'
import UserpagePlaylist from './view'

export default function UserpagePlaylistPage(): React.JSX.Element {
  const router = useRouter()
  const ulid = String(router.query.ulid ?? '')
  const { data } = useSuspenseQuery(playlistQuery(ulid))

  return <UserpagePlaylist key={ulid} data={data} />
}
