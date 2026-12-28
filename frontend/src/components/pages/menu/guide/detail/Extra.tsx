import { useTranslation } from 'react-i18next'
import { GuideKey } from 'utils/constants/guide'
import MediaShot from './MediaShot'
import PlanCompare from './PlanCompare'
import ShareRate from './ShareRate'
import style from './Detail.module.scss'

interface Props {
  guideKey: GuideKey
}

export default function GuideExtra(props: Props): React.JSX.Element {
  const { guideKey } = props

  const { t } = useTranslation()

  const title = t(`menu.guide.pages.${guideKey}.title`)

  switch (guideKey) {
    case 'video':
    case 'audio':
    case 'blog':
    case 'comic':
    case 'picture':
    case 'chat':
      return <MediaShot media={guideKey} />
    case 'series':
      return <img src="/image/guide/collect_series.png" alt={title} className={style.shot} />
    case 'playlist':
      return <img src="/image/guide/collect_playlist.jpg" alt={title} className={style.shot} />
    case 'quip':
      return <img src="/image/guide/quip_list.jpg" alt={title} width="1208" height="680" className={style.shot} />
    case 'planCompare':
      return <PlanCompare />
    case 'earning':
      return <ShareRate />
    default:
      return <></>
  }
}
