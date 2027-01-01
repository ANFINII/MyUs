import { MEDIA_SORTS } from 'utils/functions/common'
import { useListQuery } from 'components/hooks/useListQuery'
import { useMediaFilter } from 'components/hooks/useMediaFilter'
import { usePagination } from 'components/hooks/usePagination'
import { useSearch } from 'components/hooks/useSearch'
import Main from 'components/layout/Main'
import Pagination from 'components/parts/Pagination'
import HStack from 'components/parts/Stack/Horizontal'
import CardList from 'components/widgets/Card/List'
import FilterButton from 'components/widgets/Filter/Button'
import FilterResult from 'components/widgets/Filter/Result'

interface Props<T extends { ulid: string }> {
  title: string
  data: {
    items: T[]
    total: number
  }
  page: number
  Content: React.ComponentType<{ item: T; items: T[] }>
  isSale?: boolean
  tabs?: React.ReactNode
  children?: React.ReactNode
}

export default function MediaList<T extends { ulid: string }>(props: Props<T>): React.JSX.Element {
  const { title, data, page, Content, isSale = true, tabs, children } = props
  const { items, total } = data

  const { handleFilter } = useListQuery()
  const filterItems = useMediaFilter(MEDIA_SORTS, isSale)
  const search = useSearch(total)
  const { currentPage, totalPages, handlePage } = usePagination(total, page)

  const button = (
    <HStack justify="end" gap="4" wrap>
      {tabs}
      <FilterButton items={filterItems} onApply={handleFilter} />
    </HStack>
  )

  return (
    <Main title={title} search={search} button={button}>
      <FilterResult items={filterItems} count={items.length} onApply={handleFilter} />
      {children ?? <CardList items={items} Content={Content} />}
      <Pagination currentPage={currentPage} totalPages={totalPages} onChange={handlePage} />
    </Main>
  )
}
