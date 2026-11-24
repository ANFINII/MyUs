import { useSuspenseQuery } from '@tanstack/react-query'
import { playlistQuery } from 'lib/query/options'
import { useRouter } from 'components/hooks/useRouter'
import UserPagePlaylist from './view'

export default function UserPagePlaylistPage(): React.JSX.Element {
  const router = useRouter()
  const ulid = String(router.query.ulid ?? '')
  const { data } = useSuspenseQuery(playlistQuery(ulid))

  return <UserPagePlaylist key={ulid} data={data} />
}
