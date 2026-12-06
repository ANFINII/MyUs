import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { userpageAdvertisesQuery, userpageMediaQuery, userpagePlaylistsQuery, userpageQuery, userpageQuipsQuery, userpageSeriesListQuery } from 'lib/query/options'
import { UserpageMediaOut } from 'api/schema/user/userpage'
import { searchParams, selectChannelUlid } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import Userpage from './view'

const initMedia: UserpageMediaOut = { videos: [], audios: [], blogs: [], comics: [], pictures: [], chats: [] }

export default function UserpagePage(): React.JSX.Element {
  const router = useRouter()
  const params = searchParams(router.query)
  const ulid = String(router.query.ulid ?? '')
  const queryChannel = String(router.query.channel ?? '')
  const quips = useQuery(userpageQuipsQuery(ulid))
  const playlists = useQuery(userpagePlaylistsQuery(ulid))
  const advertises = useQuery(userpageAdvertisesQuery(ulid, params))
  const { data } = useSuspenseQuery(userpageQuery(ulid))
  const channelUlid = selectChannelUlid(data.channels, queryChannel)
  const media = useQuery({ ...userpageMediaQuery(ulid, channelUlid, params), enabled: channelUlid !== '' })
  const series = useQuery({ ...userpageSeriesListQuery(ulid, channelUlid), enabled: channelUlid !== '' })

  return (
    <Userpage
      key={`${ulid}${params.search ?? ''}`}
      userpage={data}
      ulid={ulid}
      channelUlid={channelUlid}
      media={media.data ?? initMedia}
      quips={quips.data ?? []}
      series={series.data?.items ?? []}
      playlists={playlists.data?.items ?? []}
      advertises={advertises.data?.items ?? []}
    />
  )
}
