import { useSuspenseQuery } from '@tanstack/react-query'
import { picturesQuery } from 'lib/query/options'
import { mediaParams } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import Pictures from './view'

export default function PicturesPage(): React.JSX.Element {
  const router = useRouter()
  const { search, sort, page, limit, offset } = mediaParams(router.query)
  const params = { search, sort, limit, offset }
  const { data } = useSuspenseQuery(picturesQuery(params))

  return <Pictures data={data} sort={sort} page={page} />
}
