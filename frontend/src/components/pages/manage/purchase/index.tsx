import { useSuspenseQuery } from '@tanstack/react-query'
import { channelsQuery, paymentAdSharesQuery, paymentMembershipJoinQuery, paymentPurchaseQuery, paymentSellerPurchaseQuery, paymentSellerQuery } from 'lib/query/options'
import ManagePurchase from './view'

export default function ManagePurchasePage(): React.JSX.Element {
  const { data: purchases } = useSuspenseQuery(paymentPurchaseQuery())
  const { data: seller } = useSuspenseQuery(paymentSellerQuery())
  const { data: sales } = useSuspenseQuery(paymentSellerPurchaseQuery())
  const { data: shares } = useSuspenseQuery(paymentAdSharesQuery())
  const { data: joins } = useSuspenseQuery(paymentMembershipJoinQuery())
  const { data: channels } = useSuspenseQuery(channelsQuery())

  return <ManagePurchase purchases={purchases} sales={sales} shares={shares} joins={joins} channels={channels} isSale={seller.isRegistered} />
}
