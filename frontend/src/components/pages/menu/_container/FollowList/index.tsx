import { useTranslation } from 'react-i18next'
import { FollowListOut } from 'api/schema/user/follow'
import { FollowSort } from 'utils/constants/enum'
import { selectFilter, sortFilter } from 'utils/functions/common'
import { useListQuery } from 'components/hooks/useListQuery'
import { usePagination } from 'components/hooks/usePagination'
import { useRouter } from 'components/hooks/useRouter'
import { useSearch } from 'components/hooks/useSearch'
import Main from 'components/layout/Main'
import Pagination from 'components/parts/Pagination'
import Tabs from 'components/parts/Tabs'
import FollowCard from 'components/widgets/Card/Follow'
import CardList from 'components/widgets/Card/List'
import FilterButton from 'components/widgets/Filter/Button'
import FilterResult from 'components/widgets/Filter/Result'
import style from './FollowList.module.scss'

interface Props {
  title: string
  count: string
  data: FollowListOut
  page: number
  sort: FollowSort
}

export default function FollowList(props: Props): React.JSX.Element {
  const { title, count, data, page, sort } = props
  const { items, total } = data

  const router = useRouter()
  const { t } = useTranslation()
  const { handleFilter } = useListQuery()
  const search = useSearch(total)
  const { currentPage, totalPages, handlePage } = usePagination(total, page)

  const tabItems = [
    { key: '/menu/followee', label: t('follow.followee') },
    { key: '/menu/follower', label: t('follow.follower') },
  ]

  const mutualOptions = [{ label: t('filter.mutual'), value: 'true' }]

  const filterItems = [
    sortFilter(t, sort, Object.values(FollowSort)),
    selectFilter(t, 'mutual', t('filter.relation'), router.query.mutual, mutualOptions),
  ]

  const handleTab = (pathname: string) => router.push({ pathname, query: { ...router.query, page: undefined } })

  const button = <FilterButton items={filterItems} onApply={handleFilter} />

  return (
    <Main title={title} count={count} search={search} button={button}>
      <Tabs items={tabItems} selected={router.pathname} className={style.tabs} onSelect={handleTab} />
      <FilterResult items={filterItems} count={items.length} onApply={handleFilter} />
      <CardList items={items} Content={FollowCard} />
      <Pagination currentPage={currentPage} totalPages={totalPages} onChange={handlePage} />
    </Main>
  )
}
