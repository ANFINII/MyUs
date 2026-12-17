import { useSuspenseQuery } from '@tanstack/react-query'
import { paymentPurchaseQuery, paymentSellerPurchaseQuery, paymentSellerQuery } from 'lib/query/options'
import ManagePurchase from './view'

export default function ManagePurchasePage(): React.JSX.Element {
  const { data: purchases } = useSuspenseQuery(paymentPurchaseQuery())
  const { data: seller } = useSuspenseQuery(paymentSellerQuery())
  const { data: sales } = useSuspenseQuery(paymentSellerPurchaseQuery())

  return <ManagePurchase purchases={purchases} sales={sales} isSale={seller.isRegistered} />
}
