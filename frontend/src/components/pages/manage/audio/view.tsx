import { queryKeys } from 'lib/query/keys'
import { deleteAudios } from 'api/internal/media/delete'
import { ChannelOut } from 'api/schema/channel'
import { AudioListOut } from 'api/schema/media'
import ManageMediaList from '../_container/MediaList'

interface Props {
  channels: ChannelOut[]
  data: AudioListOut
  page: number
}

export default function ManageAudios(props: Props): React.JSX.Element {
  const { channels, data, page } = props

  return (
    <ManageMediaList
      title="Audio"
      path="audio"
      channels={channels}
      data={data}
      page={page}
      queryKey={queryKeys.manageAudioAll}
      columns={(c) => [c.work, c.publish, c.view, c.like, c.detail]}
      isSquare
      onDelete={deleteAudios}
    />
  )
}
