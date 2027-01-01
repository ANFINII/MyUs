import { useTranslation } from 'react-i18next'
import { FollowUserOut } from 'api/schema/user/follow'
import { FollowSort } from 'utils/constants/enum'
import { activeFilters } from 'utils/functions/common'
import { useListQuery } from 'components/hooks/useListQuery'
import { useRouter } from 'components/hooks/useRouter'
import { useSearch } from 'components/hooks/useSearch'
import Main from 'components/layout/Main'
import Tabs from 'components/parts/Tabs'
import FollowCard from 'components/widgets/Card/Follow'
import CardList from 'components/widgets/Card/List'
import FilterChips from 'components/widgets/FilterChips'
import ListFilter from 'components/widgets/ListCard/Filter'
import Empty from 'components/widgets/Status/Empty'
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
  const { handleFilter } = useListQuery()
  const search = useSearch(data.length)

  const tabItems = [
    { key: '/menu/followee', label: t('follow.followee') },
    { key: '/menu/follower', label: t('follow.follower') },
  ]

  const sortOptions = Object.values(FollowSort).map((value) => ({ label: t(`sort.${value}`), value }))

  const mutualOptions = [
    { label: t('filter.all'), value: '' },
    { label: t('filter.mutual'), value: 'true' },
  ]

  const filterItems = [
    { key: 'sort', label: t('action.sort'), value: sort, options: sortOptions },
    { key: 'mutual', label: t('filter.relation'), value: String(router.query.mutual ?? ''), options: mutualOptions },
  ]

  const isEmpty = data.length === 0 && activeFilters(filterItems).length > 0
  const handleTab = (pathname: string) => router.push({ pathname, query: router.query })

  const button = <ListFilter items={filterItems} onApply={handleFilter} />

  return (
    <Main title={title} count={count} search={search} button={button}>
      <Tabs items={tabItems} selected={router.pathname} className={style.tabs} onSelect={handleTab} />
      <FilterChips items={filterItems} onApply={handleFilter} />
      {isEmpty && <Empty content={t('filter.empty')} />}
      <CardList items={data} Content={FollowCard} />
    </Main>
  )
}
