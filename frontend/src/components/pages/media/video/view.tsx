import { VideoListOut } from 'api/schema/media'
import { MediaSort, VideoType } from 'utils/constants/enum'
import VideoCard from 'components/widgets/Card/Media/Video'
import VideoTypeToggle from 'components/widgets/VideoTypeToggle'
import ShortFeed from './Short'
import MediaList from '../_container/List'

interface Props {
  data: VideoListOut
  type: VideoType
  sort: MediaSort
  page: number
  target: string
}

export default function Videos(props: Props): React.JSX.Element {
  const { data, type, sort, page, target } = props

  return (
    <MediaList title="Video" data={data} sort={sort} page={page} Content={VideoCard} tabs={<VideoTypeToggle />}>
      {type === VideoType.Short ? <ShortFeed key={`${sort}-${page}`} items={data.items} target={target} /> : undefined}
    </MediaList>
  )
}
