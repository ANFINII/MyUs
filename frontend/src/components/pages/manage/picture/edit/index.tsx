import { useSuspenseQuery } from '@tanstack/react-query'
import { categoriesQuery, channelsQuery, managePictureQuery, paymentSellerQuery } from 'lib/query/options'
import { useRouter } from 'components/hooks/useRouter'
import ManagePictureForm from '../Form'

export default function ManagePictureEditPage(): React.JSX.Element {
  const router = useRouter()
  const ulid = String(router.query.ulid ?? '')

  const { data: channels } = useSuspenseQuery(channelsQuery())
  const { data: categories } = useSuspenseQuery(categoriesQuery())
  const { data: seller } = useSuspenseQuery(paymentSellerQuery())
  const { data } = useSuspenseQuery(managePictureQuery(ulid))

  return <ManagePictureForm channels={channels} categories={categories} seller={seller} data={data} />
}
