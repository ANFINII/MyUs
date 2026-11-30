import { ComicList } from 'types/internal/media/output'
import { MediaSort } from 'utils/constants/enum'
import { MEDIA_SORTS } from 'utils/functions/common'
import { usePagination } from 'components/hooks/usePagination'
import { useSearch } from 'components/hooks/useSearch'
import Main from 'components/layout/Main'
import Pagination from 'components/parts/Pagination'
import CardList from 'components/widgets/Card/List'
import ComicCard from 'components/widgets/Card/Media/Comic'
import SortSelect from 'components/widgets/SortSelect'

interface Props {
  data: ComicList
  sort: MediaSort
  page: number
}

export default function Comics(props: Props): React.JSX.Element {
  const { data, sort, page } = props
  const { items, total } = data

  const search = useSearch(total)
  const { currentPage, totalPages, handlePage } = usePagination(total, page)

  return (
    <Main title="Comic" search={search} button={<SortSelect value={sort} sorts={MEDIA_SORTS} />}>
      <CardList items={items} Content={ComicCard} />
      <Pagination currentPage={currentPage} totalPages={totalPages} onChange={handlePage} />
    </Main>
  )
}
