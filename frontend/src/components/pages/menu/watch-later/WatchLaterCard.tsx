import { VideoOut } from 'types/internal/media/output'
import VideoCard from 'components/widgets/Card/Media/Video'

interface Props {
  item: VideoOut
}

export default function WatchLaterCard(props: Props): React.JSX.Element {
  const { item } = props

  return <VideoCard item={item} isWatchLater />
}
