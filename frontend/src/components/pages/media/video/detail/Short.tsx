import { useSuspenseQuery } from '@tanstack/react-query'
import { videosQuery } from 'lib/query/options'
import { VideoType } from 'utils/constants/enum'
import { mediaParams } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import ShortFeed from '../Short'

interface Props {
  ulid: string
  title: string
}

export default function ShortDetailPage(props: Props): React.JSX.Element {
  const { ulid, title } = props

  const router = useRouter()
  const { search, sort, limit, offset } = mediaParams(router.query)
  const { data } = useSuspenseQuery(videosQuery({ search, sort, limit, offset, type: VideoType.Short }))

  return (
    <Main metaTitle={title}>
      <ShortFeed items={data.items} target={ulid} />
    </Main>
  )
}
