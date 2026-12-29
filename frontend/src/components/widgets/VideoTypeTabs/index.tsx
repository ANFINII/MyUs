import { useTranslation } from 'react-i18next'
import { VideoType } from 'utils/constants/enum'
import { VIDEO_TYPES, videoTypeParam } from 'utils/functions/common'
import { useLiveEnabled } from 'components/hooks/useLiveEnabled'
import { useRouter } from 'components/hooks/useRouter'
import IconBroadcast from 'components/parts/Icon/Broadcast'
import IconPhone from 'components/parts/Icon/Phone'
import IconVideo from 'components/parts/Icon/Video'
import Tabs from 'components/parts/Tabs'

export default function VideoTypeTabs(): React.JSX.Element {
  const router = useRouter()
  const { t } = useTranslation()
  const isLiveEnabled = useLiveEnabled()

  const selected = videoTypeParam(router.query)

  const icons = {
    [VideoType.Normal]: <IconVideo size="18" />,
    [VideoType.Live]: <IconBroadcast size="18" />,
    [VideoType.Short]: <IconPhone size="18" />,
  }

  const items = VIDEO_TYPES.filter((value) => isLiveEnabled || value !== VideoType.Live).map((value) => {
    const label = t(`videoType.${value}`)

    const icon = (
      <>
        {icons[value]}
        {value === selected && <span>{label}</span>}
      </>
    )

    return { key: value, label, icon }
  })

  const handleType = (type: VideoType) => router.push({ pathname: router.pathname, query: { ...router.query, type, page: undefined } })

  return <Tabs items={items} selected={selected} type="pill" onSelect={handleType} />
}
