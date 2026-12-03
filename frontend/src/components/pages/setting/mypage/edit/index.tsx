import { useSuspenseQueries, useSuspenseQuery } from '@tanstack/react-query'
import { channelsQuery, paymentMembershipQuery, settingMypageQuery } from 'lib/query/options'
import SettingMypageEdit from './view'

export default function SettingMypageEditPage(): React.JSX.Element {
  const { data: channels } = useSuspenseQuery(channelsQuery())
  const { data: mypage } = useSuspenseQuery(settingMypageQuery())
  const memberships = useSuspenseQueries({ queries: channels.map((c) => paymentMembershipQuery(c.ulid)), combine: (rets) => rets.map((ret) => ret.data) })

  return <SettingMypageEdit channels={channels} mypage={mypage} memberships={memberships} />
}
