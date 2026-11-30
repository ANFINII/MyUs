import { AudioListOut } from 'types/internal/media/output'
import { MediaSort } from 'utils/constants/enum'
import AudioCard from 'components/widgets/Card/Media/Audio'
import MediaList from '../_container/List'

interface Props {
  data: AudioListOut
  sort: MediaSort
  page: number
}

export default function Audios(props: Props): React.JSX.Element {
  const { data, sort, page } = props

  return <MediaList title="Audio" data={data} sort={sort} page={page} Content={AudioCard} />
}
