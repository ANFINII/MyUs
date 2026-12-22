import { useSuspenseQuery } from '@tanstack/react-query'
import { categoriesQuery, channelsQuery, paymentSellerQuery } from 'lib/query/options'
import ManagePictureForm from '../Form'

export default function PictureCreatePage(): React.JSX.Element {
  const { data: channels } = useSuspenseQuery(channelsQuery())
  const { data: categories } = useSuspenseQuery(categoriesQuery())
  const { data: seller } = useSuspenseQuery(paymentSellerQuery())

  return <ManagePictureForm channels={channels} categories={categories} seller={seller} />
}
