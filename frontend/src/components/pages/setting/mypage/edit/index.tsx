import { useSuspenseQuery } from '@tanstack/react-query'
import { paymentSellerQuery, settingMypageQuery } from 'lib/query/options'
import SettingMypageEdit from './view'

export default function SettingMypageEditPage(): React.JSX.Element {
  const { data: mypage } = useSuspenseQuery(settingMypageQuery())
  const { data: seller } = useSuspenseQuery(paymentSellerQuery())

  return <SettingMypageEdit mypage={mypage} seller={seller} />
}
