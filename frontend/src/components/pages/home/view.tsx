import { useTranslation } from 'react-i18next'
import { HomeOut } from 'api/schema/media'
import { activeFilters, HOME_SORTS, mediaCount } from 'utils/functions/common'
import { useListQuery } from 'components/hooks/useListQuery'
import { useMediaFilter } from 'components/hooks/useMediaFilter'
import { useSearch } from 'components/hooks/useSearch'
import Main from 'components/layout/Main'
import Divide from 'components/parts/Divide'
import MediaIndexList from 'components/widgets/Card/MediaIndexList'
import FilterChips from 'components/widgets/FilterChips'
import ListFilter from 'components/widgets/ListCard/Filter'
import Empty from 'components/widgets/Status/Empty'

interface Props {
  title: string
  data: HomeOut
}

export default function Homes(props: Props): React.JSX.Element {
  const { title, data } = props

  const { t } = useTranslation()
  const { handleFilter } = useListQuery()
  const filterItems = useMediaFilter(HOME_SORTS, true)
  const search = useSearch(mediaCount(data))

  const isEmpty = mediaCount(data) === 0 && activeFilters(filterItems).length > 0

  const button = <ListFilter items={filterItems} onApply={handleFilter} />

  return (
    <Main title={title} search={search} button={button}>
      <FilterChips items={filterItems} onApply={handleFilter} />
      <Divide />
      {isEmpty && <Empty content={t('filter.empty')} />}
      <MediaIndexList media={data} />
    </Main>
  )
}
