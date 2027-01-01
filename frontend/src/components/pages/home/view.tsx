import { HomeOut } from 'api/schema/media'
import { HOME_SORTS, mediaCount } from 'utils/functions/common'
import { useListQuery } from 'components/hooks/useListQuery'
import { useMediaFilter } from 'components/hooks/useMediaFilter'
import { useSearch } from 'components/hooks/useSearch'
import Main from 'components/layout/Main'
import Divide from 'components/parts/Divide'
import MediaIndexList from 'components/widgets/Card/MediaIndexList'
import FilterResult from 'components/widgets/FilterResult'
import ListFilter from 'components/widgets/ListCard/Filter'

interface Props {
  title: string
  data: HomeOut
}

export default function Homes(props: Props): React.JSX.Element {
  const { title, data } = props
  const count = mediaCount(data)

  const { handleFilter } = useListQuery()
  const filterItems = useMediaFilter(HOME_SORTS, true)
  const search = useSearch(count)

  const button = <ListFilter items={filterItems} onApply={handleFilter} />

  return (
    <Main title={title} search={search} button={button}>
      <FilterResult items={filterItems} count={count} onApply={handleFilter}>
        <Divide />
      </FilterResult>
      <MediaIndexList media={data} />
    </Main>
  )
}
