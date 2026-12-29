import { useTranslation } from 'react-i18next'
import { VideoType } from 'utils/constants/enum'
import { videoTypeParam } from 'utils/functions/common'
import { useLiveEnabled } from 'components/hooks/useLiveEnabled'
import { useRouter } from 'components/hooks/useRouter'
import ButtonCircle from 'components/parts/Button/Circle'
import IconBroadcast from 'components/parts/Icon/Broadcast'
import IconPhone from 'components/parts/Icon/Phone'
import style from './VideoTypeToggle.module.scss'

export default function VideoTypeToggle(): React.JSX.Element {
  const router = useRouter()
  const { t } = useTranslation()
  const isLiveEnabled = useLiveEnabled()

  const selected = videoTypeParam(router.query)
  const liveItem = { type: VideoType.Live, icon: <IconBroadcast size="20" /> }
  const items = [...(isLiveEnabled ? [liveItem] : []), { type: VideoType.Short, icon: <IconPhone size="20" /> }]

  const handleType = (type: VideoType) => router.push({ pathname: router.pathname, query: { ...router.query, type: type === selected ? VideoType.Normal : type, page: undefined, video: undefined } })

  return (
    <>
      {items.map((item) => (
        <ButtonCircle key={item.type} title={t(`videoType.${item.type}`)} icon={item.icon} background="white" isPressed={item.type === selected} className={style.tool} onClick={() => handleType(item.type)} />
      ))}
    </>
  )
}
