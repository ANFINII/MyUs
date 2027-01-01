import { useTranslation } from 'react-i18next'
import { FollowUserOut } from 'api/schema/user/follow'
import { FollowSort } from 'utils/constants/enum'
import FollowList from '../_container/FollowList'

interface Props {
  data: FollowUserOut[]
  sort: FollowSort
}

export default function Followers(props: Props): React.JSX.Element {
  const { data, sort } = props

  const { t } = useTranslation()

  return <FollowList title="Follower" count={t('menu.follower.count', { count: data.length })} data={data} sort={sort} />
}
