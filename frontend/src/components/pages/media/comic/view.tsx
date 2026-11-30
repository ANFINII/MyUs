import { ComicListOut } from 'types/internal/media/output'
import { MediaSort } from 'utils/constants/enum'
import ComicCard from 'components/widgets/Card/Media/Comic'
import MediaList from '../_container/List'

interface Props {
  data: ComicListOut
  sort: MediaSort
  page: number
}

export default function Comics(props: Props): React.JSX.Element {
  const { data, sort, page } = props

  return <MediaList title="Comic" data={data} sort={sort} page={page} Content={ComicCard} />
}
