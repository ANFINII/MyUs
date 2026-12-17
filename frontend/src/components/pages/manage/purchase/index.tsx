import { useSuspenseQuery } from '@tanstack/react-query'
import { paymentPurchaseQuery } from 'lib/query/options'
import Purchases from './view'

export default function PurchasesPage(): React.JSX.Element {
  const { data } = useSuspenseQuery(paymentPurchaseQuery())

  return <Purchases data={data} />
}
