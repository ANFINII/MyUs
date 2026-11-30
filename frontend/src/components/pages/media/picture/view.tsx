import { PictureListOut } from 'types/internal/media/output'
import { MediaSort } from 'utils/constants/enum'
import PictureCard from 'components/widgets/Card/Media/Picture'
import MediaList from '../_container/List'

interface Props {
  data: PictureListOut
  sort: MediaSort
  page: number
}

export default function Pictures(props: Props): React.JSX.Element {
  const { data, sort, page } = props

  return <MediaList title="Picture" data={data} sort={sort} page={page} Content={PictureCard} />
}
