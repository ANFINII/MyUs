import { useSuspenseQuery } from '@tanstack/react-query'
import { picturesQuery } from 'lib/query/options'
import { mediaParams, pageParams } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import Pictures from './view'

export default function PicturesPage(): React.JSX.Element {
  const router = useRouter()
  const { page } = pageParams(router.query)
  const params = mediaParams(router.query)
  const { data } = useSuspenseQuery(picturesQuery(params))

  return <Pictures data={data} page={page} />
}
