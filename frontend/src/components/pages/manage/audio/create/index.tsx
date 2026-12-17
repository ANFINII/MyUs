import { useSuspenseQuery } from '@tanstack/react-query'
import { categoriesQuery, channelsQuery, paymentSellerQuery } from 'lib/query/options'
import AudioCreate from './view'

export default function AudioCreatePage(): React.JSX.Element {
  const { data: channels } = useSuspenseQuery(channelsQuery())
  const { data: categories } = useSuspenseQuery(categoriesQuery())
  const { data: seller } = useSuspenseQuery(paymentSellerQuery())

  return <AudioCreate channels={channels} categories={categories} seller={seller} />
}
