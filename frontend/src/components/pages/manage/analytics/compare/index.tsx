import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { manageAnalyticsCompareQuery, settingMypageQuery } from 'lib/query/options'
import { analyticsCompareParams } from 'utils/functions/common'
import { hasPlanFeature } from 'utils/functions/user'
import { useRouter } from 'components/hooks/useRouter'
import ManageAnalyticsCompare from './view'

export default function ManageAnalyticsComparePage(): React.JSX.Element {
  const router = useRouter()
  const params = analyticsCompareParams(router.query)
  const { data: mypage } = useSuspenseQuery(settingMypageQuery())
  const isPlan = hasPlanFeature(mypage.plan, 'analytics')
  const { data } = useQuery({ ...manageAnalyticsCompareQuery(params), enabled: isPlan })

  return <ManageAnalyticsCompare params={params} isPlan={isPlan} data={data} />
}
