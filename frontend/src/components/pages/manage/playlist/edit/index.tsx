import { useSuspenseQuery } from '@tanstack/react-query'
import { playlistQuery } from 'lib/query/options'
import { useRouter } from 'components/hooks/useRouter'
import ManagePlaylistEdit from './view'

export default function ManagePlaylistEditPage(): React.JSX.Element {
  const router = useRouter()
  const ulid = String(router.query.ulid ?? '')
  const { data } = useSuspenseQuery(playlistQuery(ulid))

  return <ManagePlaylistEdit key={ulid} data={data} />
}
