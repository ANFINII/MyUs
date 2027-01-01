import { useTranslation } from 'react-i18next'
import { FollowUserOut } from 'api/schema/user/follow'
import { FollowSort } from 'utils/constants/enum'
import { useRouter } from 'components/hooks/useRouter'
import { useSearch } from 'components/hooks/useSearch'
import Main from 'components/layout/Main'
import Tabs from 'components/parts/Tabs'
import FollowCard from 'components/widgets/Card/Follow'
import CardList from 'components/widgets/Card/List'
import SortSelect from 'components/widgets/SortSelect'
import style from './FollowList.module.scss'

interface Props {
  title: string
  count: string
  data: FollowUserOut[]
  sort: FollowSort
}

export default function FollowList(props: Props): React.JSX.Element {
  const { title, count, data, sort } = props

  const router = useRouter()
  const { t } = useTranslation()
  const search = useSearch(data.length)

  const tabItems = [
    { key: '/menu/followee', label: t('follow.followee') },
    { key: '/menu/follower', label: t('follow.follower') },
  ]

  const handleTab = (pathname: string) => router.push({ pathname, query: router.query })

  const button = <SortSelect value={sort} sorts={Object.values(FollowSort)} />

  return (
    <Main title={title} count={count} search={search} button={button}>
      <Tabs items={tabItems} selected={router.pathname} className={style.tabs} onSelect={handleTab} />
      <CardList items={data} Content={FollowCard} />
    </Main>
  )
}
