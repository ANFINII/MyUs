import { useSuspenseQuery } from '@tanstack/react-query'
import { seriesQuery } from 'lib/query/options'
import { useRouter } from 'components/hooks/useRouter'
import UserPageSeries from './view'

export default function UserPageSeriesPage(): React.JSX.Element {
  const router = useRouter()
  const ulid = String(router.query.ulid ?? '')
  const { data } = useSuspenseQuery(seriesQuery(ulid))

  return <UserPageSeries key={ulid} data={data} />
}
