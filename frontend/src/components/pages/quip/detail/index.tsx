import { useSuspenseQuery } from '@tanstack/react-query'
import { quipQuery, quipRepliesQuery } from 'lib/query/options'
import { useRouter } from 'components/hooks/useRouter'
import QuipDetail from './view'

export default function QuipDetailPage(): React.JSX.Element {
  const router = useRouter()
  const ulid = String(router.query.ulid ?? '')

  const { data } = useSuspenseQuery(quipQuery(ulid))
  const mainUlid = data.parentUlid ?? data.ulid
  const { data: main } = useSuspenseQuery(quipQuery(mainUlid))
  const { data: replies } = useSuspenseQuery(quipRepliesQuery(mainUlid))

  return <QuipDetail key={ulid} data={main} replies={replies} target={data.parentUlid ? data : undefined} />
}
