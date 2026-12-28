import { useTranslation } from 'react-i18next'
import { queryKeys } from 'lib/query/keys'
import { deleteVideos } from 'api/internal/media/delete'
import { ChannelOut } from 'api/schema/channel'
import { VideoListOut } from 'api/schema/media'
import { VideoType } from 'utils/constants/enum'
import { meVideoTypeParam, VIDEO_TYPES } from 'utils/functions/common'
import { useLiveEnabled } from 'components/hooks/useLiveEnabled'
import { useRouter } from 'components/hooks/useRouter'
import Tabs from 'components/parts/Tabs'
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
  const tabItems = [{ key: '', label: t('filter.all') }, ...types.map((value) => ({ key: value, label: t(`videoType.${value}`) }))]

  const handleType = (value: string) => router.push({ pathname: router.pathname, query: { ...router.query, type: value || undefined, page: 1, video: undefined } })

  return (
    <ManageMediaList
      title="Video"
      path="video"
      channels={channels}
      data={data}
      page={page}
      queryKey={queryKeys.manageVideoAll}
      columns={(c) => [c.thumbnail, c.title, c.content, c.encodeStatus, c.view, c.like, c.detail, c.publish, c.publishedAt]}
      tabs={<Tabs items={tabItems} selected={type ?? ''} type="pill" size="s" onSelect={handleType} />}
      onDelete={deleteVideos}
    />
  )
}
