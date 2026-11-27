import { useSuspenseQuery } from '@tanstack/react-query'
import { manageAdsQuery } from 'lib/query/options'
import { pageParams } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import ManageAds from './view'

export default function ManageAdsPage(): React.JSX.Element {
  const router = useRouter()
  const { search, page, limit, offset } = pageParams(router.query)
  const params = { search, limit, offset }
  const { data } = useSuspenseQuery(manageAdsQuery(params))

  return <ManageAds key={`${search}-${page}`} data={data} page={page} />
}
