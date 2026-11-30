import { MediaHome } from 'types/internal/media/output'
import { MediaSort } from 'utils/constants/enum'
import { mediaCount } from 'utils/functions/common'
import { useSearch } from 'components/hooks/useSearch'
import Main from 'components/layout/Main'
import Divide from 'components/parts/Divide'
import MediaIndexList from 'components/widgets/Card/MediaIndexList'
import SortSelect from 'components/widgets/SortSelect'

interface Props {
  title: string
  data: MediaHome
  sort: MediaSort
}

export default function Homes(props: Props): React.JSX.Element {
  const { title, data, sort } = props

  const search = useSearch(mediaCount(data))

  return (
    <Main title={title} search={search} button={<SortSelect value={sort} sorts={Object.values(MediaSort)} />}>
      <Divide />
      <MediaIndexList media={data} />
    </Main>
  )
}
