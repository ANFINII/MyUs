import { useTranslation } from 'react-i18next'
import { VideoType } from 'utils/constants/enum'
import { VIDEO_TYPES, videoTypeParam } from 'utils/functions/common'
import { useLiveEnabled } from 'components/hooks/useLiveEnabled'
import { useRouter } from 'components/hooks/useRouter'
import Tabs from 'components/parts/Tabs'

export default function VideoTypeTabs(): React.JSX.Element {
  const router = useRouter()
  const { t } = useTranslation()

  const isLiveEnabled = useLiveEnabled()

  const items = VIDEO_TYPES.filter((value) => isLiveEnabled || value !== VideoType.Live).map((value) => ({ key: value, label: t(`videoType.${value}`) }))
  const handleType = (type: VideoType) => router.push({ pathname: router.pathname, query: { ...router.query, type, page: undefined, video: undefined } })

  return <Tabs items={items} selected={videoTypeParam(router.query)} type="pill" onSelect={handleType} />
}
