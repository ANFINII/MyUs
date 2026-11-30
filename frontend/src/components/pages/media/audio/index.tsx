import { useSuspenseQuery } from '@tanstack/react-query'
import { audiosQuery } from 'lib/query/options'
import { mediaParams } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import Audios from './view'

export default function AudiosPage(): React.JSX.Element {
  const router = useRouter()
  const { search, sort, page, limit, offset } = mediaParams(router.query)
  const params = { search, sort, limit, offset }
  const { data } = useSuspenseQuery(audiosQuery(params))

  return <Audios data={data} sort={sort} page={page} />
}
