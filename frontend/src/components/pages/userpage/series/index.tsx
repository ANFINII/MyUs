import { useSuspenseQuery } from '@tanstack/react-query'
import { seriesQuery } from 'lib/query/options'
import { useRouter } from 'components/hooks/useRouter'
import UserpageSeries from './view'

export default function UserpageSeriesPage(): React.JSX.Element {
  const router = useRouter()
  const ulid = String(router.query.ulid ?? '')
  const { data } = useSuspenseQuery(seriesQuery(ulid))

  return <UserpageSeries key={ulid} data={data} />
}
