import { useTranslation } from 'react-i18next'
import { queryKeys } from 'lib/query/keys'
import { deleteVideos } from 'api/internal/media/delete'
import { ChannelOut } from 'api/schema/channel'
import { VideoListOut } from 'api/schema/media'
import { VideoType } from 'utils/constants/enum'
import { meVideoTypeParam, VIDEO_TYPES } from 'utils/functions/common'
import { useLiveEnabled } from 'components/hooks/useLiveEnabled'
import { useRouter } from 'components/hooks/useRouter'
import ManageMediaList from '../_container/MediaList'

interface Props {
  channels: ChannelOut[]
  data: VideoListOut
  page: number
}

export default function ManageVideos(props: Props): React.JSX.Element {
  const { channels, data, page } = props

  const router = useRouter()
  const { t } = useTranslation()
  const isLiveEnabled = useLiveEnabled()

  const type = meVideoTypeParam(router.query)
  const types = VIDEO_TYPES.filter((value) => isLiveEnabled || value === type || value !== VideoType.Live)
  const typeOptions = [{ label: t('filter.all'), value: '' }, ...types.map((value) => ({ label: t(`videoType.${value}`), value }))]

  return (
    <ManageMediaList
      title="Video"
      path="video"
      channels={channels}
      data={data}
      page={page}
      queryKey={queryKeys.manageVideoAll}
      columns={(c) => [c.thumbnail, c.title, c.content, c.encodeStatus, c.view, c.like, c.detail, c.publish, c.publishedAt]}
      filters={[{ key: 'type', label: t('manage.table.type'), value: type ?? '', options: typeOptions }]}
      onDelete={deleteVideos}
    />
  )
}
