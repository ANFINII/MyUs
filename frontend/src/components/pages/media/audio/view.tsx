import { AudioListOut } from 'api/schema/media'
import AudioCard from 'components/widgets/Card/Media/Audio'
import MediaList from '../_container/List'

interface Props {
  data: AudioListOut
  page: number
}

export default function Audios(props: Props): React.JSX.Element {
  const { data, page } = props

  return <MediaList title="Audio" data={data} page={page} Content={AudioCard} />
}
