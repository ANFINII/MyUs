import { useSuspenseQuery } from '@tanstack/react-query'
import { channelsQuery, paymentMembershipQuery, settingMypageQuery } from 'lib/query/options'
import { useRouter } from 'components/hooks/useRouter'
import ManageChannelEdit from './view'

export default function ManageChannelEditPage(): React.JSX.Element {
  const router = useRouter()
  const ulid = String(router.query.ulid ?? '')

  const { data: channels } = useSuspenseQuery(channelsQuery())
  const { data: membership } = useSuspenseQuery(paymentMembershipQuery(ulid))
  const { data: mypage } = useSuspenseQuery(settingMypageQuery())
  const channel = channels.find((c) => c.ulid === ulid)!

  return <ManageChannelEdit key={ulid} channel={channel} membership={membership} plan={mypage.plan} />
}
