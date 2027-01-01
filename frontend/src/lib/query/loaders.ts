import { noop, QueryClient } from '@tanstack/react-query'
import { redirect } from '@tanstack/react-router'
import {
  blogQuery,
  blogsQuery,
  categoriesQuery,
  channelsQuery,
  chatQuery,
  chatsQuery,
  comicQuery,
  comicsQuery,
  followersQuery,
  followeesQuery,
  globalAdvertisesQuery,
  homeQuery,
  manageAdvertiseQuery,
  manageAdvertiseReportQuery,
  manageAdvertisesQuery,
  manageAnalyticsQuery,
  manageAnalyticsCompareQuery,
  manageAnalyticsMediaQuery,
  manageBlogQuery,
  manageBlogsQuery,
  manageChatQuery,
  manageChatsQuery,
  manageComicQuery,
  manageComicsQuery,
  manageAudioQuery,
  manageAudiosQuery,
  managePictureQuery,
  managePicturesQuery,
  manageSeriesListQuery,
  manageSeriesQuery,
  manageVideoQuery,
  manageVideosQuery,
  audioQuery,
  audiosQuery,
  passwordResetQuery,
  paymentAdPriceQuery,
  paymentAdShareChannelQuery,
  paymentAdSharesQuery,
  paymentMembershipQuery,
  paymentPlansQuery,
  paymentPurchaseQuery,
  paymentMembershipJoinQuery,
  paymentSellerPurchaseQuery,
  paymentSellerQuery,
  paymentSubscriptionQuery,
  pictureQuery,
  picturesQuery,
  quipQuery,
  quipRepliesQuery,
  quipsQuery,
  rankingQuery,
  settingMypageQuery,
  settingCustomQuery,
  settingNotificationQuery,
  settingProfileQuery,
  signupQuery,
  subscribeChannelsQuery,
  watchLaterVideosQuery,
  watchHistoryQuery,
  userpageAdvertisesQuery,
  userpageMediaQuery,
  userpageQuipsQuery,
  userpagePlaylistsQuery,
  userpageSeriesListQuery,
  userpageQuery,
  userQuery,
  videoQuery,
  videosQuery,
  seriesQuery,
  playlistQuery,
  playlistsQuery,
  relationChildrenQuery,
} from 'lib/query/options'
import { viewSource } from 'lib/source'
import { postEmailChange } from 'api/internal/auth'
import { postMediaView } from 'api/internal/media/common'
import { getUserMe, postUserpageView } from 'api/internal/user'
import { ErrorType, MediaType, VideoType } from 'utils/constants/enum'
import { AD_PRICE_PARAMS } from 'utils/functions/advertise'
import {
  analyticsCompareParams,
  analyticsParams,
  capitalize,
  followParams,
  homeParams,
  mediaParams,
  pageParams,
  quipHashtag,
  quipSearch,
  quipTab,
  rankingParams,
  searchParams,
  selectChannelUlid,
  meParams,
  adTypeParam,
  videoTypeParam,
  watchHistoryParams,
} from 'utils/functions/common'
import { hasPlanFeature } from 'utils/functions/user'

export interface PageLoad<TParams> {
  queryClient: QueryClient
  params: TParams
  search: Record<string, string>
}

const listParams = (query: Record<string, string>) => {
  const { search, limit, offset } = pageParams(query)
  return { search, limit, offset }
}

const withCategories = <T>(queryClient: QueryClient, load: Promise<T>): Promise<T> => {
  queryClient.query(categoriesQuery()).catch(noop)
  return load
}

const manageListParams = async (queryClient: QueryClient, search: Record<string, string>) => {
  const [channels] = await Promise.all([queryClient.query(channelsQuery()), queryClient.query(categoriesQuery())])
  return { ...listParams(search), ...meParams(search), channel: search.channel || channels[0]?.ulid }
}

const verifyLoader = async <T>(token: string | undefined, load: (token: string) => Promise<T>): Promise<T> => {
  if (!token) throw redirect({ href: '/account/login' })
  try {
    return await load(token)
  } catch {
    throw redirect({ href: '/account/login' })
  }
}

export const signupLoader = ({ queryClient, search }: PageLoad<object>) => verifyLoader(search.token, (token) => queryClient.query(signupQuery(token)))
export const passwordResetLoader = ({ queryClient, search }: PageLoad<object>) => verifyLoader(search.token, (token) => queryClient.query(passwordResetQuery(token)))
export const withdrawalLoader = ({ queryClient }: PageLoad<object>) => queryClient.query(userQuery())

export const homeLoader = ({ queryClient, search }: PageLoad<object>) => withCategories(queryClient, queryClient.query(homeQuery(homeParams(search))))
export const videosLoader = ({ queryClient, search }: PageLoad<object>) => withCategories(queryClient, queryClient.query(videosQuery({ ...mediaParams(search), type: videoTypeParam(search) })))
export const audiosLoader = ({ queryClient, search }: PageLoad<object>) => withCategories(queryClient, queryClient.query(audiosQuery(mediaParams(search))))
export const blogsLoader = ({ queryClient, search }: PageLoad<object>) => withCategories(queryClient, queryClient.query(blogsQuery(mediaParams(search))))
export const comicsLoader = ({ queryClient, search }: PageLoad<object>) => withCategories(queryClient, queryClient.query(comicsQuery(mediaParams(search))))
export const picturesLoader = ({ queryClient, search }: PageLoad<object>) => withCategories(queryClient, queryClient.query(picturesQuery(mediaParams(search))))
export const chatsLoader = ({ queryClient, search }: PageLoad<object>) => withCategories(queryClient, queryClient.query(chatsQuery(mediaParams(search))))

export const videoLoader = async ({ queryClient, params, search }: PageLoad<{ ulid: string }>) => {
  const advertises = queryClient.query(globalAdvertisesQuery(true)).catch(noop)
  const data = await queryClient.query(videoQuery(params.ulid))
  if (data.detail.type === VideoType.Short) return queryClient.query(videosQuery({ ...mediaParams(search), type: VideoType.Short }))
  postMediaView({ ulid: params.ulid, mediaType: MediaType.Video, source: viewSource() })
  return advertises
}

export const audioLoader = ({ queryClient, params }: PageLoad<{ ulid: string }>) => {
  postMediaView({ ulid: params.ulid, mediaType: MediaType.Audio, source: viewSource() })
  return queryClient.query(audioQuery(params.ulid))
}

export const blogLoader = ({ queryClient, params }: PageLoad<{ ulid: string }>) => {
  postMediaView({ ulid: params.ulid, mediaType: MediaType.Blog, source: viewSource() })
  return queryClient.query(blogQuery(params.ulid))
}

export const comicLoader = ({ queryClient, params }: PageLoad<{ ulid: string }>) => {
  postMediaView({ ulid: params.ulid, mediaType: MediaType.Comic, source: viewSource() })
  return queryClient.query(comicQuery(params.ulid))
}

export const pictureLoader = ({ queryClient, params }: PageLoad<{ ulid: string }>) => {
  postMediaView({ ulid: params.ulid, mediaType: MediaType.Picture, source: viewSource() })
  return queryClient.query(pictureQuery(params.ulid))
}

export const chatLoader = ({ queryClient, params }: PageLoad<{ ulid: string }>) => {
  postMediaView({ ulid: params.ulid, mediaType: MediaType.Chat, source: viewSource() })
  const advertises = queryClient.query(globalAdvertisesQuery(false)).catch(noop)
  return Promise.all([queryClient.query(chatQuery(params.ulid)), advertises])
}

export const chatThreadLoader = ({ queryClient, params }: PageLoad<{ ulid: string }>) => {
  const advertises = queryClient.query(globalAdvertisesQuery(false)).catch(noop)
  return Promise.all([queryClient.query(chatQuery(params.ulid)), advertises])
}

export const seriesLoader = ({ queryClient, params }: PageLoad<{ ulid: string }>) => queryClient.query(seriesQuery(params.ulid))

export const paymentPurchaseLoader = ({ queryClient }: PageLoad<object>) =>
  Promise.all([
    queryClient.query(paymentPurchaseQuery()),
    queryClient.query(paymentSellerQuery()),
    queryClient.query(paymentSellerPurchaseQuery()),
    queryClient.query(paymentAdSharesQuery()),
    queryClient.query(paymentMembershipJoinQuery()),
    queryClient.query(channelsQuery()),
  ])

export const playlistsLoader = ({ queryClient }: PageLoad<object>) => queryClient.query(playlistsQuery())
export const playlistLoader = ({ queryClient, params }: PageLoad<{ ulid: string }>) => queryClient.query(playlistQuery(params.ulid))

export const relationChildrenLoader = ({ queryClient, params, search }: PageLoad<{ type: string; ulid: string }>) =>
  queryClient.query(relationChildrenQuery(capitalize(params.type), params.ulid, mediaParams(search).sort))

export const userpageLoader = ({ queryClient, params, search }: PageLoad<{ ulid: string }>) => {
  const query = searchParams(search)
  postUserpageView(params.ulid)
  const userpage = queryClient.query(userpageQuery(params.ulid))

  const media = userpage
    .then((data) => {
      const channelUlid = selectChannelUlid(data.channels, search.channel)
      return channelUlid ? queryClient.query(userpageMediaQuery(params.ulid, channelUlid, query)) : undefined
    })
    .catch(noop)

  const quips = queryClient.query(userpageQuipsQuery(params.ulid)).catch(noop)

  const series = userpage
    .then((data) => {
      const channelUlid = selectChannelUlid(data.channels, search.channel)
      return channelUlid ? queryClient.query(userpageSeriesListQuery(params.ulid, channelUlid)) : undefined
    })
    .catch(noop)

  const playlists = queryClient.query(userpagePlaylistsQuery(params.ulid)).catch(noop)
  const advertises = queryClient.query(userpageAdvertisesQuery(params.ulid, query)).catch(noop)
  return Promise.all([userpage, media, quips, series, playlists, advertises])
}

export const rankingLoader = ({ queryClient, search }: PageLoad<object>) => queryClient.query(rankingQuery(rankingParams(search)))
export const subscribeChannelsLoader = ({ queryClient }: PageLoad<object>) => queryClient.query(subscribeChannelsQuery())
export const watchLaterVideosLoader = ({ queryClient }: PageLoad<object>) => queryClient.query(watchLaterVideosQuery())
export const watchHistoryLoader = ({ queryClient, search }: PageLoad<object>) => queryClient.query(watchHistoryQuery(watchHistoryParams(search)))
export const quipsLoader = async ({ queryClient, search }: PageLoad<object>) => {
  const userRet = await getUserMe()
  return queryClient.query(quipsQuery(quipTab(search, !userRet.isErr()), quipHashtag(search), quipSearch(search)))
}
export const quipLoader = async ({ queryClient, params }: PageLoad<{ ulid: string }>) => {
  const data = await queryClient.query(quipQuery(params.ulid))
  const ulid = data.parentUlid ?? data.ulid
  return Promise.all([queryClient.query(quipQuery(ulid)), queryClient.query(quipRepliesQuery(ulid))])
}

export const followeesLoader = ({ queryClient, search }: PageLoad<object>) => queryClient.query(followeesQuery(followParams(search)))
export const followersLoader = ({ queryClient, search }: PageLoad<object>) => queryClient.query(followersQuery(followParams(search)))

export const settingProfileLoader = ({ queryClient }: PageLoad<object>) => queryClient.query(settingProfileQuery())
export const settingMypageLoader = async ({ queryClient }: PageLoad<object>) => {
  const [, channels] = await Promise.all([queryClient.query(settingMypageQuery()), queryClient.query(channelsQuery()), queryClient.query(paymentSellerQuery())])
  return Promise.all(channels.flatMap((c) => [queryClient.query(paymentMembershipQuery(c.ulid)), queryClient.query(paymentAdShareChannelQuery(c.ulid))]))
}
export const settingMypageEditLoader = ({ queryClient }: PageLoad<object>) => queryClient.query(settingMypageQuery())
export const settingCustomLoader = ({ queryClient }: PageLoad<object>) => queryClient.query(settingCustomQuery())
export const settingNotificationLoader = ({ queryClient }: PageLoad<object>) => queryClient.query(settingNotificationQuery())
export const settingEmailConfirmLoader = async ({ search }: PageLoad<object>) => {
  const ret = await postEmailChange({ token: search.token ?? '' })
  if (ret.isErr() && ret.error.type !== ErrorType.Validation) throw ret.error
  throw redirect({ href: '/account/login', reloadDocument: true })
}
export const settingPasswordLoader = ({ queryClient }: PageLoad<object>) => queryClient.query(userQuery())
export const settingPaymentLoader = ({ queryClient }: PageLoad<object>) =>
  Promise.all([
    queryClient.query(settingMypageQuery()),
    queryClient.query(paymentSubscriptionQuery()),
    queryClient.query(paymentPlansQuery()),
  ])

export const manageLoader = ({ queryClient }: PageLoad<object>) => queryClient.query(userQuery())
export const manageChannelsLoader = async ({ queryClient }: PageLoad<object>) => {
  const channels = await queryClient.query(channelsQuery())
  return Promise.all(channels.map((c) => queryClient.query(paymentMembershipQuery(c.ulid))))
}
export const manageChannelLoader = ({ queryClient, params }: PageLoad<{ ulid: string }>) =>
  Promise.all([
    queryClient.query(channelsQuery()),
    queryClient.query(paymentMembershipQuery(params.ulid)),
    queryClient.query(paymentAdShareChannelQuery(params.ulid)),
    queryClient.query(settingMypageQuery()),
    queryClient.query(paymentSellerQuery()),
  ])
export const manageCreateLoader = ({ queryClient }: PageLoad<object>) => Promise.all([queryClient.query(channelsQuery()), queryClient.query(categoriesQuery())])
export const manageSaleCreateLoader = ({ queryClient }: PageLoad<object>) =>
  Promise.all([queryClient.query(channelsQuery()), queryClient.query(categoriesQuery()), queryClient.query(paymentSellerQuery())])
export const manageAdvertiseCreateLoader = ({ queryClient }: PageLoad<object>) =>
  Promise.all([queryClient.query(manageAdvertisesQuery({})), queryClient.query(paymentAdPriceQuery(AD_PRICE_PARAMS))])

export const manageVideosLoader = async ({ queryClient, search }: PageLoad<object>) => queryClient.query(manageVideosQuery({ ...(await manageListParams(queryClient, search)), type: videoTypeParam(search) }))
export const manageAudiosLoader = async ({ queryClient, search }: PageLoad<object>) => queryClient.query(manageAudiosQuery(await manageListParams(queryClient, search)))
export const manageBlogsLoader = async ({ queryClient, search }: PageLoad<object>) => queryClient.query(manageBlogsQuery(await manageListParams(queryClient, search)))
export const manageComicsLoader = async ({ queryClient, search }: PageLoad<object>) => queryClient.query(manageComicsQuery(await manageListParams(queryClient, search)))
export const managePicturesLoader = async ({ queryClient, search }: PageLoad<object>) => queryClient.query(managePicturesQuery(await manageListParams(queryClient, search)))
export const manageChatsLoader = async ({ queryClient, search }: PageLoad<object>) => queryClient.query(manageChatsQuery(await manageListParams(queryClient, search)))
export const manageAdvertisesLoader = ({ queryClient, search }: PageLoad<object>) => queryClient.query(manageAdvertisesQuery({ ...listParams(search), type: adTypeParam(search) }))
export const manageAnalyticsLoader = async ({ queryClient, search }: PageLoad<object>) => {
  const mypage = await queryClient.query(settingMypageQuery())
  if (!hasPlanFeature(mypage.plan, 'analytics')) return mypage
  return queryClient.query(manageAnalyticsQuery(analyticsParams(search)))
}
export const manageAnalyticsCompareLoader = async ({ queryClient, search }: PageLoad<object>) => {
  const mypage = await queryClient.query(settingMypageQuery())
  if (!hasPlanFeature(mypage.plan, 'analytics')) return mypage
  return queryClient.query(manageAnalyticsCompareQuery(analyticsCompareParams(search)))
}
export const manageAnalyticsMediaLoader = async ({ queryClient, params, search }: PageLoad<{ type: string; ulid: string }>) => {
  const mypage = await queryClient.query(settingMypageQuery())
  if (!hasPlanFeature(mypage.plan, 'analytics')) return mypage
  return queryClient.query(manageAnalyticsMediaQuery(capitalize(params.type), params.ulid, analyticsParams(search).period))
}
export const manageSeriesListLoader = async ({ queryClient, search }: PageLoad<object>) => {
  const channels = await queryClient.query(channelsQuery())
  return queryClient.query(manageSeriesListQuery(search.channel || channels[0]?.ulid || ''))
}

export const manageVideoLoader = ({ queryClient, params }: PageLoad<{ ulid: string }>) =>
  Promise.all([queryClient.query(manageVideoQuery(params.ulid)), queryClient.query(channelsQuery()), queryClient.query(categoriesQuery())])
export const manageAudioLoader = ({ queryClient, params }: PageLoad<{ ulid: string }>) =>
  Promise.all([queryClient.query(manageAudioQuery(params.ulid)), queryClient.query(channelsQuery()), queryClient.query(categoriesQuery()), queryClient.query(paymentSellerQuery())])
export const manageBlogLoader = ({ queryClient, params }: PageLoad<{ ulid: string }>) =>
  Promise.all([queryClient.query(manageBlogQuery(params.ulid)), queryClient.query(channelsQuery()), queryClient.query(categoriesQuery()), queryClient.query(paymentSellerQuery())])
export const manageComicLoader = ({ queryClient, params }: PageLoad<{ ulid: string }>) =>
  Promise.all([queryClient.query(manageComicQuery(params.ulid)), queryClient.query(channelsQuery()), queryClient.query(categoriesQuery()), queryClient.query(paymentSellerQuery())])
export const managePictureLoader = ({ queryClient, params }: PageLoad<{ ulid: string }>) =>
  Promise.all([queryClient.query(managePictureQuery(params.ulid)), queryClient.query(channelsQuery()), queryClient.query(categoriesQuery()), queryClient.query(paymentSellerQuery())])
export const manageChatLoader = ({ queryClient, params }: PageLoad<{ ulid: string }>) =>
  Promise.all([queryClient.query(manageChatQuery(params.ulid)), queryClient.query(channelsQuery()), queryClient.query(categoriesQuery()), queryClient.query(paymentSellerQuery())])
export const manageAdvertiseLoader = ({ queryClient, params }: PageLoad<{ ulid: string }>) => queryClient.query(manageAdvertiseQuery(params.ulid))
export const manageAdvertiseReportLoader = ({ queryClient, params }: PageLoad<{ ulid: string }>) =>
  Promise.all([queryClient.query(manageAdvertiseQuery(params.ulid)), queryClient.query(manageAdvertiseReportQuery(params.ulid))])
export const manageSeriesLoader = ({ queryClient, params }: PageLoad<{ ulid: string }>) => queryClient.query(manageSeriesQuery(params.ulid))
