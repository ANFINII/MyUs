import { useTranslation } from 'react-i18next'
import { VideoType } from 'utils/constants/enum'
import { videoTypeParam } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import Tabs from 'components/parts/Tabs'
import style from './VideoTypeTabs.module.scss'

export default function VideoTypeTabs(): React.JSX.Element {
  const router = useRouter()
  const { t } = useTranslation()

  const items = Object.values(VideoType).map((value) => ({ key: value, label: t(`videoType.${value}`) }))
  const handleType = (type: VideoType) => router.push({ pathname: router.pathname, query: { ...router.query, type, page: undefined, video: undefined } })

  return (
    <div className={style.type_tabs}>
      <Tabs items={items} selected={videoTypeParam(router.query)} type="pill" onSelect={handleType} />
    </div>
  )
}
