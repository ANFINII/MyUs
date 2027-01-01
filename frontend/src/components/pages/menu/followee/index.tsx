import { useSuspenseQuery } from '@tanstack/react-query'
import { followeesQuery } from 'lib/query/options'
import { followParams } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import Followees from './view'

export default function FolloweesPage(): React.JSX.Element {
  const router = useRouter()
  const params = followParams(router.query)
  const { data } = useSuspenseQuery(followeesQuery(params))

  return <Followees data={data} sort={params.sort} />
}
