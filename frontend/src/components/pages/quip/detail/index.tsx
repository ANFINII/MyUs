import { useSuspenseQuery } from '@tanstack/react-query'
import { quipQuery } from 'lib/query/options'
import { useRouter } from 'components/hooks/useRouter'
import QuipDetail from './view'

export default function QuipDetailPage(): React.JSX.Element {
  const router = useRouter()
  const ulid = String(router.query.ulid ?? '')

  const { data } = useSuspenseQuery(quipQuery(ulid))

  return <QuipDetail key={ulid} data={data} />
}
