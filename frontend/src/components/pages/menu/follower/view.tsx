import { useTranslation } from 'react-i18next'
import { FollowListOut } from 'api/schema/user/follow'
import { FollowSort } from 'utils/constants/enum'
import FollowList from '../_container/FollowList'

interface Props {
  data: FollowListOut
  page: number
  sort: FollowSort
}

export default function Followers(props: Props): React.JSX.Element {
  const { data, page, sort } = props

  const { t } = useTranslation()

  return <FollowList title="Follower" count={t('menu.follower.count', { count: data.total })} data={data} page={page} sort={sort} />
}
