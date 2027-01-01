import { PictureListOut } from 'api/schema/media'
import PictureCard from 'components/widgets/Card/Media/Picture'
import MediaList from '../_container/List'

interface Props {
  data: PictureListOut
  page: number
}

export default function Pictures(props: Props): React.JSX.Element {
  const { data, page } = props

  return <MediaList title="Picture" data={data} page={page} Content={PictureCard} />
}
