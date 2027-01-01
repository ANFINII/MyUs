import { useTranslation } from 'react-i18next'
import { FollowUserOut } from 'api/schema/user/follow'
import { FollowSort } from 'utils/constants/enum'
import FollowList from '../_container/FollowList'

interface Props {
  data: FollowUserOut[]
  sort: FollowSort
}

export default function Followees(props: Props): React.JSX.Element {
  const { data, sort } = props

  const { t } = useTranslation()

  return <FollowList title="Followee" count={t('menu.followee.count', { count: data.length })} data={data} sort={sort} />
}
