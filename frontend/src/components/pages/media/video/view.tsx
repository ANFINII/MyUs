import { VideoListOut } from 'api/schema/media'
import { MediaSort } from 'utils/constants/enum'
import VideoCard from 'components/widgets/Card/Media/Video'
import VideoTypeTabs from 'components/widgets/VideoTypeTabs'
import MediaList from '../_container/List'

interface Props {
  data: VideoListOut
  sort: MediaSort
  page: number
}

export default function Videos(props: Props): React.JSX.Element {
  const { data, sort, page } = props

  return <MediaList title="Video" data={data} sort={sort} page={page} Content={VideoCard} tabs={<VideoTypeTabs />} />
}
