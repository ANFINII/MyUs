import { useSuspenseQuery } from '@tanstack/react-query'
import { comicsQuery } from 'lib/query/options'
import { mediaParams } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import Comics from './view'

export default function ComicsPage(): React.JSX.Element {
  const router = useRouter()
  const { search, sort, page, limit, offset } = mediaParams(router.query)
  const params = { search, sort, limit, offset }
  const { data } = useSuspenseQuery(comicsQuery(params))

  return <Comics data={data} sort={sort} page={page} />
}
