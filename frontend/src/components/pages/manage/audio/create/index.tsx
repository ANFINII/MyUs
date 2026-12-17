import { useSuspenseQuery } from '@tanstack/react-query'
import { categoriesQuery, channelsQuery, paymentSellerQuery } from 'lib/query/options'
import ManageAudioCreate from './view'

export default function ManageAudioCreatePage(): React.JSX.Element {
  const { data: channels } = useSuspenseQuery(channelsQuery())
  const { data: categories } = useSuspenseQuery(categoriesQuery())
  const { data: seller } = useSuspenseQuery(paymentSellerQuery())

  return <ManageAudioCreate channels={channels} categories={categories} seller={seller} />
}
