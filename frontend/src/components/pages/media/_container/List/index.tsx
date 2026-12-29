import { MediaSort } from 'utils/constants/enum'
import { MEDIA_SORTS } from 'utils/functions/common'
import { usePagination } from 'components/hooks/usePagination'
import { useSearch } from 'components/hooks/useSearch'
import Main from 'components/layout/Main'
import Pagination from 'components/parts/Pagination'
import HStack from 'components/parts/Stack/Horizontal'
import CardList from 'components/widgets/Card/List'
import SortSelect from 'components/widgets/SortSelect'

interface Props<T extends { ulid: string }> {
  title: string
  data: {
    items: T[]
    total: number
  }
  sort: MediaSort
  page: number
  Content: React.ComponentType<{ item: T; items: T[] }>
  tabs?: React.ReactNode
  children?: React.ReactNode
}

export default function MediaList<T extends { ulid: string }>(props: Props<T>): React.JSX.Element {
  const { title, data, sort, page, Content, tabs, children } = props
  const { items, total } = data

  const search = useSearch(total)
  const { currentPage, totalPages, handlePage } = usePagination(total, page)

  const button = (
    <HStack justify="end" gap="4" wrap>
      {tabs}
      <SortSelect value={sort} sorts={MEDIA_SORTS} hasLabel={!tabs} />
    </HStack>
  )

  return (
    <Main title={title} search={search} button={button}>
      {children ?? <CardList items={items} Content={Content} />}
      <Pagination currentPage={currentPage} totalPages={totalPages} onChange={handlePage} />
    </Main>
  )
}
