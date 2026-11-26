import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { userPageAdvertisesQuery, userPageMediaQuery, userPagePlaylistsQuery, userPageQuery, userPageSeriesListQuery } from 'lib/query/options'
import { UserPageMedia } from 'types/internal/userpage'
import { searchParams, selectChannelUlid } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import Userpage from './view'

const initMedia: UserPageMedia = { videos: [], audios: [], blogs: [], comics: [], pictures: [], chats: [] }

export default function UserpagePage(): React.JSX.Element {
  const router = useRouter()
  const params = searchParams(router.query)
  const ulid = String(router.query.ulid ?? '')
  const queryChannel = String(router.query.channel ?? '')
  const { data } = useSuspenseQuery(userPageQuery(ulid))
  const channelUlid = selectChannelUlid(data.channels, queryChannel)
  const media = useQuery({ ...userPageMediaQuery(ulid, channelUlid, params), enabled: channelUlid !== '' })
  const series = useQuery({ ...userPageSeriesListQuery(ulid, channelUlid), enabled: channelUlid !== '' })
  const playlists = useQuery(userPagePlaylistsQuery(ulid))
  const advertises = useQuery(userPageAdvertisesQuery(ulid, params))

  return (
    <Userpage
      key={`${ulid}${params.search ?? ''}`}
      userPage={data}
      ulid={ulid}
      channelUlid={channelUlid}
      media={media.data ?? initMedia}
      series={series.data?.items ?? []}
      playlists={playlists.data?.items ?? []}
      advertises={advertises.data?.items ?? []}
    />
  )
}
