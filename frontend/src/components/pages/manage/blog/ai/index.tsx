import { useSuspenseQuery } from '@tanstack/react-query'
import { manageBlogQuery } from 'lib/query/options'
import { useRouter } from 'components/hooks/useRouter'
import ManageBlogAi from './view'

export default function ManageBlogAiPage(): React.JSX.Element {
  const router = useRouter()
  const ulid = String(router.query.ulid ?? '')
  const field = router.query.field === 'paidText' ? 'paidText' : 'richtext'

  const { data } = useSuspenseQuery(manageBlogQuery(ulid))

  return <ManageBlogAi key={`${ulid}-${field}`} data={data} field={field} />
}
