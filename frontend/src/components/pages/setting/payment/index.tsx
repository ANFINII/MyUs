import { useSuspenseQuery } from '@tanstack/react-query'
import { paymentPlansQuery, paymentSubscriptionQuery, settingMypageQuery } from 'lib/query/options'
import { useRouter } from 'components/hooks/useRouter'
import PaymentChange from './Change'
import Payment from './view'

export default function PaymentPage(): React.JSX.Element {
  const router = useRouter()
  const { data: mypage } = useSuspenseQuery(settingMypageQuery())
  const { data: subscription } = useSuspenseQuery(paymentSubscriptionQuery())
  const { data: planPrices } = useSuspenseQuery(paymentPlansQuery())

  if (router.query.mode === 'change') return <PaymentChange mypage={mypage} planPrices={planPrices} />
  return <Payment mypage={mypage} subscription={subscription} planPrices={planPrices} />
}
