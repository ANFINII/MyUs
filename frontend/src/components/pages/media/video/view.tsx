import { VideoListOut } from 'api/schema/media'
import VideoCard from 'components/widgets/Card/Media/Video'
import VideoTypeTabs from 'components/widgets/VideoTypeTabs'
import MediaList from '../_container/List'

interface Props {
  data: VideoListOut
  page: number
}

export default function Videos(props: Props): React.JSX.Element {
  const { data, page } = props

  return <MediaList title="Video" data={data} page={page} Content={VideoCard} isSale={false} tabs={<VideoTypeTabs />} />
}
