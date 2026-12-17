import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { manageAnalyticsMediaQuery, settingMypageQuery } from 'lib/query/options'
import { analyticsParams, capitalize } from 'utils/functions/common'
import { hasPlanFeature } from 'utils/functions/user'
import { useRouter } from 'components/hooks/useRouter'
import ManageAnalyticsMedia from './view'

export default function ManageAnalyticsMediaPage(): React.JSX.Element {
  const router = useRouter()
  const mediaType = capitalize(String(router.query.type ?? ''))
  const ulid = String(router.query.ulid ?? '')
  const { period } = analyticsParams(router.query)
  const { data: mypage } = useSuspenseQuery(settingMypageQuery())
  const isPlan = hasPlanFeature(mypage.plan, 'analytics')
  const { data } = useQuery({ ...manageAnalyticsMediaQuery(mediaType, ulid, period), enabled: isPlan })

  return <ManageAnalyticsMedia period={period} isPlan={isPlan} data={data} />
}
