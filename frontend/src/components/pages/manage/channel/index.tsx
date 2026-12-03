import { useSuspenseQueries, useSuspenseQuery } from '@tanstack/react-query'
import { channelsQuery, paymentMembershipQuery } from 'lib/query/options'
import ManageChannelList from './view'

export default function ManageChannelListPage(): React.JSX.Element {
  const { data: channels } = useSuspenseQuery(channelsQuery())
  const memberships = useSuspenseQueries({ queries: channels.map((c) => paymentMembershipQuery(c.ulid)), combine: (rets) => rets.map((ret) => ret.data) })

  return <ManageChannelList channels={channels} memberships={memberships} />
}
