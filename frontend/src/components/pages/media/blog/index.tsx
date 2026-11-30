import { useSuspenseQuery } from '@tanstack/react-query'
import { blogsQuery } from 'lib/query/options'
import { mediaParams } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import Blogs from './view'

export default function BlogsPage(): React.JSX.Element {
  const router = useRouter()
  const { search, sort, page, limit, offset } = mediaParams(router.query)
  const params = { search, sort, limit, offset }
  const { data } = useSuspenseQuery(blogsQuery(params))

  return <Blogs data={data} sort={sort} page={page} />
}
