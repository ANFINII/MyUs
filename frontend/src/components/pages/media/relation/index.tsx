import { useSuspenseQuery } from '@tanstack/react-query'
import { relationChildrenQuery } from 'lib/query/options'
import { capitalize } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import MediaRelationChildren from './view'

export default function MediaRelationChildrenPage(): React.JSX.Element {
  const router = useRouter()
  const mediaType = capitalize(String(router.query.type ?? ''))
  const ulid = String(router.query.ulid ?? '')
  const { data } = useSuspenseQuery(relationChildrenQuery(mediaType, ulid))

  return <MediaRelationChildren key={ulid} data={data} />
}
