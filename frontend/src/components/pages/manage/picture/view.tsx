import { useTranslation } from 'react-i18next'
import { queryKeys } from 'lib/query/keys'
import { deletePictures } from 'api/internal/media/delete'
import { ChannelOut } from 'api/schema/channel/channel'
import { PictureListOut } from 'api/schema/media/media'
import ManageMediaList from '../_container/MediaList'

interface Props {
  channels: ChannelOut[]
  data: PictureListOut
  page: number
}

export default function ManagePictures(props: Props): React.JSX.Element {
  const { channels, data, page } = props

  const { t } = useTranslation()

  return (
    <ManageMediaList
      title="Picture"
      path="picture"
      channels={channels}
      data={data}
      page={page}
      queryKey={queryKeys.managePictureAll}
      columns={(c) => [{ ...c.thumbnail, header: t('manage.table.image') }, c.title, c.content, c.view, c.like, c.detail, c.publish, c.publishedAt]}
      onDelete={deletePictures}
    />
  )
}
