import { useTranslation } from 'react-i18next'
import { GuideKey } from 'utils/constants/guide'
import MediaShot from './MediaShot'
import PlanCompare from './PlanCompare'
import ScreenShot from './ScreenShot'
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
    case 'signup':
      return <ScreenShot name="signup" alt={title} />
    case 'login':
      return <ScreenShot name="login" alt={title} />
    case 'profile':
      return <ScreenShot name="profile" alt={title} />
    case 'mypage':
      return <ScreenShot name="mypage" alt={title} />
    case 'password':
      return <ScreenShot name="password" alt={title} />
    case 'withdrawal':
      return <ScreenShot name="withdrawal" alt={title} />
    case 'custom':
      return <ScreenShot name="custom" alt={title} />
    case 'notification':
      return <ScreenShot name="notification" alt={title} />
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
    case 'aiConnect':
      return <ScreenShot name="ai_connect" alt={title} />
    case 'planApply':
      return <ScreenShot name="plan_apply" alt={title} />
    case 'planChange':
      return <ScreenShot name="plan_change" alt={title} />
    case 'planPayment':
      return <ScreenShot name="plan_payment" alt={title} />
    case 'planCancel':
      return <ScreenShot name="plan_cancel" alt={title} />
    case 'planResume':
      return <ScreenShot name="plan_resume" alt={title} />
    case 'firstPost':
      return <ScreenShot name="first_post" alt={title} />
    case 'publish':
      return <ScreenShot name="publish" alt={title} />
    case 'hashtag':
      return <ScreenShot name="hashtag" alt={title} />
    case 'manageView':
      return <ScreenShot name="manage_view" alt={title} />
    case 'manageSearch':
      return <ScreenShot name="manage_search" alt={title} />
    case 'manageSort':
      return <ScreenShot name="manage_sort" alt={title} />
    case 'manageEdit':
      return <ScreenShot name="manage_edit" alt={title} />
    case 'encode':
      return <ScreenShot name="encode" alt={title} />
    case 'purchase':
      return <ScreenShot name="purchase" alt={title} />
    case 'analytics':
      return <ScreenShot name="analytics" alt={title} />
    case 'analyticsRange':
      return <ScreenShot name="analytics_range" alt={title} />
    case 'analyticsAi':
      return <ScreenShot name="analytics_ai" alt={title} />
    case 'sale':
      return <ScreenShot name="sale" alt={title} />
    case 'saleStop':
      return <ScreenShot name="sale_stop" alt={title} />
    case 'membershipOpen':
      return <ScreenShot name="membership_open" alt={title} />
    case 'membershipLimited':
      return <ScreenShot name="membership_limited" alt={title} />
    case 'membershipEdit':
      return <ScreenShot name="membership_edit" alt={title} />
    case 'adShare':
      return <ScreenShot name="ad_share" alt={title} />
    case 'advertiseApply':
      return <ScreenShot name="advertise_apply" alt={title} />
    case 'seller':
      return <ScreenShot name="seller" alt={title} />
    case 'planCompare':
      return <PlanCompare />
    case 'earning':
      return <ShareRate />
    default:
      return <></>
  }
}
