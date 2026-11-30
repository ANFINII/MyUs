import { queryKeys } from 'lib/query/keys'
import { ChannelOut } from 'types/internal/channel'
import { AudioListOut } from 'types/internal/media/output'
import { deleteManageAudios } from 'api/internal/manage/delete'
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
      onDelete={deleteManageAudios}
    />
  )
}
