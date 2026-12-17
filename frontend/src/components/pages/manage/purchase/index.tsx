import { useSuspenseQuery } from '@tanstack/react-query'
import { paymentMembershipJoinQuery, paymentMembershipMemberQuery, paymentPurchaseQuery, paymentSellerPurchaseQuery, paymentSellerQuery } from 'lib/query/options'
import ManagePurchase from './view'

export default function ManagePurchasePage(): React.JSX.Element {
  const { data: purchases } = useSuspenseQuery(paymentPurchaseQuery())
  const { data: seller } = useSuspenseQuery(paymentSellerQuery())
  const { data: sales } = useSuspenseQuery(paymentSellerPurchaseQuery())
  const { data: joins } = useSuspenseQuery(paymentMembershipJoinQuery())
  const { data: members } = useSuspenseQuery(paymentMembershipMemberQuery())

  return <ManagePurchase purchases={purchases} sales={sales} joins={joins} members={members} isSale={seller.isRegistered} />
}
