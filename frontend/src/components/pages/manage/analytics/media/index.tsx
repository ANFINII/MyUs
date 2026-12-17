import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { manageAnalyticsMediaQuery, settingMypageQuery } from 'lib/query/options'
import { analyticsParams, capitalize } from 'utils/functions/common'
import { hasPlanFeature } from 'utils/functions/user'
import { useRouter } from 'components/hooks/useRouter'
import AnalyticsMedia from './view'

export default function AnalyticsMediaPage(): React.JSX.Element {
  const router = useRouter()
  const mediaType = capitalize(String(router.query.type ?? ''))
  const ulid = String(router.query.ulid ?? '')
  const { period } = analyticsParams(router.query)
  const { data: mypage } = useSuspenseQuery(settingMypageQuery())
  const isPlan = hasPlanFeature(mypage.plan, 'analytics')
  const { data } = useQuery({ ...manageAnalyticsMediaQuery(mediaType, ulid, period), enabled: isPlan })

  return <AnalyticsMedia period={period} isPlan={isPlan} data={data} />
}
