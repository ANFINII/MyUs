import { useSuspenseQuery } from '@tanstack/react-query'
import { paymentPurchaseQuery } from 'lib/query/options'
import ManagePurchase from './view'

export default function ManagePurchasePage(): React.JSX.Element {
  const { data } = useSuspenseQuery(paymentPurchaseQuery())

  return <ManagePurchase data={data} />
}
