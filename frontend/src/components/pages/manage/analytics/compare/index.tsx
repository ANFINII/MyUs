import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { manageAnalyticsCompareQuery, settingMypageQuery } from 'lib/query/options'
import { hasPlanFeature } from 'utils/functions/user'
import ManageAnalyticsCompare from './view'

export default function ManageAnalyticsComparePage(): React.JSX.Element {
  const { data: mypage } = useSuspenseQuery(settingMypageQuery())
  const isPlan = hasPlanFeature(mypage.plan, 'analytics')
  const { data } = useQuery({ ...manageAnalyticsCompareQuery(), enabled: isPlan })

  return <ManageAnalyticsCompare isPlan={isPlan} data={data} />
}
