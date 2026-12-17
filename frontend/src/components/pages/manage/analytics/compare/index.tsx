import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { manageAnalyticsCompareQuery, settingMypageQuery } from 'lib/query/options'
import { analyticsCompareParams } from 'utils/functions/common'
import { hasPlanFeature } from 'utils/functions/user'
import { useRouter } from 'components/hooks/useRouter'
import AnalyticsCompare from './view'

export default function AnalyticsComparePage(): React.JSX.Element {
  const router = useRouter()
  const params = analyticsCompareParams(router.query)
  const { data: mypage } = useSuspenseQuery(settingMypageQuery())
  const isPlan = hasPlanFeature(mypage.plan, 'analytics')
  const { data } = useQuery({ ...manageAnalyticsCompareQuery(params), enabled: isPlan })

  return <AnalyticsCompare params={params} isPlan={isPlan} data={data} />
}
