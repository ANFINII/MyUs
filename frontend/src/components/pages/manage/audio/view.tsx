import { queryKeys } from 'lib/query/keys'
import { deleteAudios } from 'api/internal/media/delete'
import { ChannelOut } from 'api/schema/channel/channel'
import { AudioListOut } from 'api/schema/media/media'
import ExImage from 'components/parts/ExImage'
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
      columns={(c) => [{ ...c.thumbnail, cell: (m) => <ExImage src={m.image || m.channel.avatar} width="54" height="54" /> }, c.title, c.content, c.encodeStatus, c.view, c.like, c.detail, c.publish, c.publishedAt]}
      onDelete={deleteAudios}
    />
  )
}
