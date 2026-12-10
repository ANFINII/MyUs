import { useSuspenseQuery } from '@tanstack/react-query'
import { relationChildrenQuery } from 'lib/query/options'
import { capitalize, mediaParams } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import MediaRelationChildren from './view'

export default function MediaRelationChildrenPage(): React.JSX.Element {
  const router = useRouter()
  const mediaType = capitalize(String(router.query.type ?? ''))
  const ulid = String(router.query.ulid ?? '')
  const { sort } = mediaParams(router.query)
  const { data } = useSuspenseQuery(relationChildrenQuery(mediaType, ulid, sort))

  return <MediaRelationChildren key={ulid} data={data} sort={sort} />
}
