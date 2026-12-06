import { useSuspenseQuery } from '@tanstack/react-query'
import { quipQuery, quipRepliesQuery } from 'lib/query/options'
import { useRouter } from 'components/hooks/useRouter'
import QuipDetail from './view'

export default function QuipDetailPage(): React.JSX.Element {
  const router = useRouter()
  const ulid = String(router.query.ulid ?? '')

  const { data: replies } = useSuspenseQuery(quipRepliesQuery(ulid))
  const { data } = useSuspenseQuery(quipQuery(ulid))

  return <QuipDetail key={ulid} data={data} replies={replies} />
}
