import { useSuspenseQuery } from '@tanstack/react-query'
import { comicsQuery } from 'lib/query/options'
import { mediaParams, pageParams } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import Comics from './view'

export default function ComicsPage(): React.JSX.Element {
  const router = useRouter()
  const { page } = pageParams(router.query)
  const params = mediaParams(router.query)
  const { data } = useSuspenseQuery(comicsQuery(params))

  return <Comics data={data} page={page} />
}
