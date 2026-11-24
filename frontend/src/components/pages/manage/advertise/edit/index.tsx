import { useSuspenseQuery } from '@tanstack/react-query'
import { categoriesQuery, manageAdvertiseQuery } from 'lib/query/options'
import { useRouter } from 'components/hooks/useRouter'
import ManageAdvertiseEdit from './view'

export default function ManageAdvertiseEditPage(): React.JSX.Element {
  const router = useRouter()
  const ulid = String(router.query.ulid ?? '')
  const { data } = useSuspenseQuery(manageAdvertiseQuery(ulid))
  const { data: categories } = useSuspenseQuery(categoriesQuery())

  return <ManageAdvertiseEdit data={data} categories={categories} />
}
