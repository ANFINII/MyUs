import { useSuspenseQuery } from '@tanstack/react-query'
import { audiosQuery } from 'lib/query/options'
import { mediaParams, pageParams } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import Audios from './view'

export default function AudiosPage(): React.JSX.Element {
  const router = useRouter()
  const { page } = pageParams(router.query)
  const params = mediaParams(router.query)
  const { data } = useSuspenseQuery(audiosQuery(params))

  return <Audios data={data} page={page} />
}
