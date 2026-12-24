import { useSuspenseQuery } from '@tanstack/react-query'
import { settingMypageQuery } from 'lib/query/options'
import PaymentSuccess from './view'

export default function PaymentSuccessPage(): React.JSX.Element {
  const { data: mypage } = useSuspenseQuery(settingMypageQuery())

  return <PaymentSuccess mypage={mypage} />
}
