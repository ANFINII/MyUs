import { queryKeys } from 'lib/query/keys'
import { ChannelOut } from 'types/internal/channel'
import { VideoListOut } from 'types/internal/media/output'
import { deleteManageVideos } from 'api/internal/manage/delete'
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
      onDelete={deleteManageVideos}
    />
  )
}
