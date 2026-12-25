import { useSuspenseQuery } from '@tanstack/react-query'
import { manageAdvertiseQuery, manageAdvertiseReportQuery } from 'lib/query/options'
import { useRouter } from 'components/hooks/useRouter'
import ManageAdvertiseReport from './view'

export default function ManageAdvertiseReportPage(): React.JSX.Element {
  const router = useRouter()
  const ulid = String(router.query.ulid ?? '')
  const { data } = useSuspenseQuery(manageAdvertiseQuery(ulid))
  const { data: report } = useSuspenseQuery(manageAdvertiseReportQuery(ulid))

  return <ManageAdvertiseReport data={data} report={report} />
}
