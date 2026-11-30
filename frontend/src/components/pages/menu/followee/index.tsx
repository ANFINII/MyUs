import { useSuspenseQuery } from '@tanstack/react-query'
import { followeesQuery } from 'lib/query/options'
import { searchParams } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import Follows from './view'

export default function FolloweesPage(): React.JSX.Element {
  const router = useRouter()
  const params = searchParams(router.query)
  const { data } = useSuspenseQuery(followeesQuery(params))

  return <Follows data={data} />
}
