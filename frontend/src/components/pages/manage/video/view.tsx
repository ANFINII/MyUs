import { queryKeys } from 'lib/query/keys'
import { deleteVideos } from 'api/internal/media/delete'
import { ChannelOut } from 'api/schema/channel'
import { VideoListOut } from 'api/schema/media'
import VideoTypeTabs from 'components/widgets/VideoTypeTabs'
import style from './Video.module.scss'
import ManageMediaList from '../_container/MediaList'

interface Props {
  channels: ChannelOut[]
  data: VideoListOut
  page: number
}

export default function ManageVideos(props: Props): React.JSX.Element {
  const { channels, data, page } = props

  return (
    <ManageMediaList
      title="Video"
      path="video"
      channels={channels}
      data={data}
      page={page}
      queryKey={queryKeys.manageVideoAll}
      columns={(c) => [c.thumbnail, c.title, c.content, c.encodeStatus, c.view, c.like, c.detail, c.publish, c.publishedAt]}
      tabs={
        <div className={style.type_tabs}>
          <VideoTypeTabs />
        </div>
      }
      onDelete={deleteVideos}
    />
  )
}
