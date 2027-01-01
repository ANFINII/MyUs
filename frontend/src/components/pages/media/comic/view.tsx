import { ComicListOut } from 'api/schema/media'
import ComicCard from 'components/widgets/Card/Media/Comic'
import MediaList from '../_container/List'

interface Props {
  data: ComicListOut
  page: number
}

export default function Comics(props: Props): React.JSX.Element {
  const { data, page } = props

  return <MediaList title="Comic" data={data} page={page} Content={ComicCard} />
}
