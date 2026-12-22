import { useSuspenseQuery } from '@tanstack/react-query'
import { categoriesQuery, channelsQuery, manageComicQuery, paymentSellerQuery } from 'lib/query/options'
import { useRouter } from 'components/hooks/useRouter'
import ManageComicForm from '../Form'

export default function ManageComicEditPage(): React.JSX.Element {
  const router = useRouter()
  const ulid = String(router.query.ulid ?? '')

  const { data: channels } = useSuspenseQuery(channelsQuery())
  const { data: categories } = useSuspenseQuery(categoriesQuery())
  const { data: seller } = useSuspenseQuery(paymentSellerQuery())
  const { data } = useSuspenseQuery(manageComicQuery(ulid))

  return <ManageComicForm channels={channels} categories={categories} seller={seller} data={data} />
}
