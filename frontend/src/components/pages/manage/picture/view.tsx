import { queryKeys } from 'lib/query/keys'
import { deletePictures } from 'api/internal/media/delete'
import { ChannelOut } from 'api/schema/channel'
import { PictureListOut } from 'api/schema/media'
import ManageMediaList from '../_container/MediaList'

interface Props {
  channels: ChannelOut[]
  data: PictureListOut
  page: number
}

export default function ManagePictures(props: Props): React.JSX.Element {
  const { channels, data, page } = props

  return (
    <ManageMediaList
      title="Picture"
      path="picture"
      channels={channels}
      data={data}
      page={page}
      queryKey={queryKeys.managePictureAll}
      columns={(c) => [c.work, c.publish, c.view, c.like, c.detail]}
      onDelete={deletePictures}
    />
  )
}
