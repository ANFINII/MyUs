import { useSuspenseQueries, useSuspenseQuery } from '@tanstack/react-query'
import { channelsQuery, paymentAdShareChannelQuery, paymentMembershipQuery, paymentSellerQuery, settingMypageQuery } from 'lib/query/options'
import SettingMypage from './view'

export default function SettingMypagePage(): React.JSX.Element {
  const { data: channels } = useSuspenseQuery(channelsQuery())
  const { data: mypage } = useSuspenseQuery(settingMypageQuery())
  const { data: seller } = useSuspenseQuery(paymentSellerQuery())
  const memberships = useSuspenseQueries({ queries: channels.map((c) => paymentMembershipQuery(c.ulid)), combine: (rets) => rets.map((ret) => ret.data) })
  const shareChannels = useSuspenseQueries({ queries: channels.map((c) => paymentAdShareChannelQuery(c.ulid)), combine: (rets) => rets.map((ret) => ret.data) })

  return <SettingMypage channels={channels} mypage={mypage} seller={seller} memberships={memberships} shareChannels={shareChannels} />
}
