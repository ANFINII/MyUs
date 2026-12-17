import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { manageAnalyticsQuery, settingMypageQuery } from 'lib/query/options'
import { analyticsParams } from 'utils/functions/common'
import { hasPlanFeature } from 'utils/functions/user'
import { useRouter } from 'components/hooks/useRouter'
import Analytics from './view'

export default function AnalyticsPage(): React.JSX.Element {
  const router = useRouter()
  const params = analyticsParams(router.query)
  const { data: mypage } = useSuspenseQuery(settingMypageQuery())
  const isPlan = hasPlanFeature(mypage.plan, 'analytics')
  const { data } = useQuery({ ...manageAnalyticsQuery(params), enabled: isPlan })

  return <Analytics params={params} isPlan={isPlan} data={data} />
}
