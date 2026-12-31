import { queryOptions } from '@tanstack/react-query'
import { toQuery } from 'lib/query/client'
import { queryKeys } from 'lib/query/keys'
import { getAdvertisesMe, getAdvertise, getAdvertiseReport, getGlobalAdvertises } from 'api/internal/advertise'
import { getAnalytics, getAnalyticsAiHistory, getAnalyticsCompare, getAnalyticsMedia } from 'api/internal/analytics'
import { getEmailChangeVerify, getPasswordResetVerify, getSignupVerify } from 'api/internal/auth'
import { getChannels, getChannelSubscribe } from 'api/internal/channel'
import { getLiveMe, getLive, getLiveConfig } from 'api/internal/live'
import { getPlaylistsMe, getPlaylists, getPlaylist } from 'api/internal/media/collection/playlist'
import { getSeriesListMe, getSeriesMe, getSeriesList, getSeries } from 'api/internal/media/collection/series'
import { getHiresList, getHires, getMediaLink, getWatchLater, getWatchHistory } from 'api/internal/media/common'
import { getVideoMe, getAudioMe, getBlogMe, getComicMe, getPictureMe, getChatMe, getVideo, getAudio, getBlog, getComic, getPicture, getChat } from 'api/internal/media/detail'
import { getMessageLinks } from 'api/internal/media/interaction/message'
import {
  getHome,
  getRanking,
  getVideosMe,
  getAudiosMe,
  getBlogsMe,
  getComicsMe,
  getPicturesMe,
  getChatsMe,
  getVideos,
  getAudios,
  getBlogs,
  getComics,
  getPictures,
  getChats,
} from 'api/internal/media/list'
import { getCategories } from 'api/internal/media/metadata/category'
import { getRelation, getRelationChildren } from 'api/internal/media/metadata/relation'
import { getPaymentAdPrice, getPaymentAdShareChannel, getPaymentAdShares, getPaymentAdShareWorks, getPaymentMembership, getPaymentMembershipJoins, getPaymentPlans, getPaymentPurchases, getPaymentSeller, getPaymentSellerPurchases, getPaymentSubscription } from 'api/internal/payment'
import { getQuip, getQuipHashtagTrend, getQuips, getQuipsByTab } from 'api/internal/quip'
import { getFollowees, getFollowers, getUserMe, getUserpage, getUserpageAdvertises, getUserpageMedia } from 'api/internal/user'
import { getSettingCustom, getSettingMypage, getSettingNotification, getSettingProfile } from 'api/internal/user/setting'
import { AdvertisePriceIn, AdvertiseSearchIn } from 'api/schema/advertise'
import { AnalyticsAiHistoryIn, AnalyticsCompareIn, AnalyticsIn } from 'api/schema/analytics'
import { SearchIn } from 'api/schema/common'
import { VideoSearchIn, RankingIn } from 'api/schema/media'
import { WatchHistoryIn } from 'api/schema/media/collection/watchHistory'
import { AnalyticsPeriod, MediaSort, MediaType, QuipTab } from 'utils/constants/enum'
import { quipParams } from 'utils/functions/common'

const LIVE_REFETCH_MS = 10000

export const userQuery = () => queryOptions({ queryKey: queryKeys.user, queryFn: () => toQuery(getUserMe()), refetchOnMount: false })
export const signupQuery = (token: string) => queryOptions({ queryKey: queryKeys.signupVerify(token), queryFn: () => toQuery(getSignupVerify(token)) })
export const emailChangeQuery = (token: string) => queryOptions({ queryKey: queryKeys.emailChangeVerify(token), queryFn: () => toQuery(getEmailChangeVerify(token)) })
export const passwordResetQuery = (token: string) => queryOptions({ queryKey: queryKeys.passwordResetVerify(token), queryFn: () => toQuery(getPasswordResetVerify(token)) })
export const channelsQuery = () => queryOptions({ queryKey: queryKeys.channels, queryFn: () => toQuery(getChannels()), refetchOnMount: false })
export const subscribeChannelsQuery = () => queryOptions({ queryKey: queryKeys.subscribeChannels, queryFn: () => toQuery(getChannelSubscribe()), refetchOnMount: false })
export const watchLaterVideosQuery = () => queryOptions({ queryKey: queryKeys.watchLaterVideos, queryFn: () => toQuery(getWatchLater()), refetchOnMount: false })
export const watchHistoryQuery = (params: WatchHistoryIn) =>
  queryOptions({ queryKey: queryKeys.watchHistory(params), queryFn: () => toQuery(getWatchHistory(params)), refetchOnMount: false })
export const hiresListQuery = () => queryOptions({ queryKey: queryKeys.hiresList, queryFn: () => toQuery(getHiresList()) })
export const hiresQuery = (ulid: string) =>
  queryOptions({ queryKey: queryKeys.hires(ulid), queryFn: () => toQuery(getHires(ulid)), staleTime: Infinity, gcTime: 0, refetchOnReconnect: false })
export const categoriesQuery = () => queryOptions({ queryKey: queryKeys.categories, queryFn: () => toQuery(getCategories()), refetchOnMount: false })

export const homeQuery = (params: SearchIn) => queryOptions({ queryKey: queryKeys.home(params), queryFn: () => toQuery(getHome(params)), refetchOnMount: false })
export const rankingQuery = (params: RankingIn) => queryOptions({ queryKey: queryKeys.ranking(params), queryFn: () => toQuery(getRanking(params)), refetchOnMount: false })

export const videosQuery = (params: VideoSearchIn) => queryOptions({ queryKey: queryKeys.mediaVideos(params), queryFn: () => toQuery(getVideos(params)), refetchOnMount: false })
export const audiosQuery = (params: SearchIn) => queryOptions({ queryKey: queryKeys.mediaAudios(params), queryFn: () => toQuery(getAudios(params)), refetchOnMount: false })
export const blogsQuery = (params: SearchIn) => queryOptions({ queryKey: queryKeys.mediaBlogs(params), queryFn: () => toQuery(getBlogs(params)), refetchOnMount: false })
export const comicsQuery = (params: SearchIn) => queryOptions({ queryKey: queryKeys.mediaComics(params), queryFn: () => toQuery(getComics(params)), refetchOnMount: false })
export const picturesQuery = (params: SearchIn) => queryOptions({ queryKey: queryKeys.mediaPictures(params), queryFn: () => toQuery(getPictures(params)), refetchOnMount: false })
export const chatsQuery = (params: SearchIn) => queryOptions({ queryKey: queryKeys.mediaChats(params), queryFn: () => toQuery(getChats(params)), refetchOnMount: false })

export const videoQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.mediaVideo(ulid), queryFn: () => toQuery(getVideo(ulid)), refetchOnMount: false })
export const audioQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.mediaAudio(ulid), queryFn: () => toQuery(getAudio(ulid)), refetchOnMount: false })
export const blogQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.mediaBlog(ulid), queryFn: () => toQuery(getBlog(ulid)), refetchOnMount: false })
export const comicQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.mediaComic(ulid), queryFn: () => toQuery(getComic(ulid)), refetchOnMount: false })
export const pictureQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.mediaPicture(ulid), queryFn: () => toQuery(getPicture(ulid)), refetchOnMount: false })
export const chatQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.mediaChat(ulid), queryFn: () => toQuery(getChat(ulid)), refetchOnMount: false })

export const mediaLinkQuery = (mediaType: MediaType, ulid: string) =>
  queryOptions({ queryKey: queryKeys.mediaLink(mediaType, ulid), queryFn: () => toQuery(getMediaLink(mediaType, ulid)), refetchOnMount: false })

export const messageLinksQuery = (ulids: string[]) =>
  queryOptions({ queryKey: queryKeys.messageLinks(ulids), queryFn: () => toQuery(getMessageLinks(ulids)), enabled: ulids.length > 0, refetchOnMount: false })

export const liveMeQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.liveMe(ulid), queryFn: () => toQuery(getLiveMe(ulid)), refetchInterval: LIVE_REFETCH_MS })
export const liveQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.live(ulid), queryFn: () => toQuery(getLive(ulid)), refetchInterval: LIVE_REFETCH_MS })
export const liveConfigQuery = () => queryOptions({ queryKey: queryKeys.liveConfig, queryFn: () => toQuery(getLiveConfig()), refetchOnMount: false })

export const quipsQuery = (tab: QuipTab, hashtag: string) =>
  queryOptions({
    queryKey: queryKeys.quips(tab, hashtag),
    queryFn: () => toQuery(hashtag ? getQuips({ hashtag, ...quipParams }) : getQuipsByTab(tab, quipParams)),
    refetchOnMount: false,
  })
export const quipHashtagTrendQuery = () => queryOptions({ queryKey: queryKeys.quipHashtagTrend, queryFn: () => toQuery(getQuipHashtagTrend()), refetchOnMount: false })
export const quipQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.quip(ulid), queryFn: () => toQuery(getQuip(ulid)), refetchOnMount: false })

export const quipRepliesQuery = (ulid: string) =>
  queryOptions({ queryKey: queryKeys.quipReplies(ulid), queryFn: () => toQuery(getQuips({ parent: ulid, ...quipParams })), refetchOnMount: false })

export const seriesQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.mediaSeries(ulid), queryFn: () => toQuery(getSeries(ulid)), refetchOnMount: false })

export const playlistsQuery = () => queryOptions({ queryKey: queryKeys.mediaPlaylists, queryFn: () => toQuery(getPlaylistsMe()), refetchOnMount: false })
export const playlistQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.mediaPlaylist(ulid), queryFn: () => toQuery(getPlaylist(ulid)), refetchOnMount: false })

export const relationQuery = (mediaType: string, ulid: string) =>
  queryOptions({ queryKey: queryKeys.mediaRelation(mediaType, ulid), queryFn: () => toQuery(getRelation(mediaType, ulid)) })
export const relationChildrenQuery = (mediaType: string, ulid: string, sort: MediaSort) =>
  queryOptions({ queryKey: queryKeys.mediaRelationChildren(mediaType, ulid, sort), queryFn: () => toQuery(getRelationChildren(mediaType, ulid, sort)), refetchOnMount: false })

export const userpageQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.userpage(ulid), queryFn: () => toQuery(getUserpage(ulid)), refetchOnMount: false })
export const userpageMediaQuery = (ulid: string, channelUlid: string, params: SearchIn) =>
  queryOptions({ queryKey: queryKeys.userpageMedia(ulid, channelUlid, params), queryFn: () => toQuery(getUserpageMedia(ulid, channelUlid, params)), refetchOnMount: false })
export const userpageQuipsQuery = (ulid: string) =>
  queryOptions({ queryKey: queryKeys.userpageQuips(ulid), queryFn: () => toQuery(getQuips({ author: ulid, ...quipParams })), refetchOnMount: false })
export const userpageSeriesListQuery = (ulid: string, channelUlid: string) =>
  queryOptions({ queryKey: queryKeys.userpageSeriesList(ulid, channelUlid), queryFn: () => toQuery(getSeriesList(channelUlid)), refetchOnMount: false })
export const userpagePlaylistsQuery = (ulid: string) =>
  queryOptions({ queryKey: queryKeys.userpagePlaylists(ulid), queryFn: () => toQuery(getPlaylists(ulid)), refetchOnMount: false })
export const userpageAdvertisesQuery = (ulid: string, params: SearchIn) =>
  queryOptions({ queryKey: queryKeys.userpageAdvertises(ulid, params), queryFn: () => toQuery(getUserpageAdvertises(ulid, params)), refetchOnMount: false })
export const globalAdvertisesQuery = (isVideo: boolean) =>
  queryOptions({ queryKey: queryKeys.globalAdvertises(isVideo), queryFn: () => toQuery(getGlobalAdvertises(isVideo)), refetchOnMount: false })

export const followeesQuery = (params: SearchIn) => queryOptions({ queryKey: queryKeys.followees(params), queryFn: () => toQuery(getFollowees(params)), refetchOnMount: false })
export const followersQuery = (params: SearchIn) => queryOptions({ queryKey: queryKeys.followers(params), queryFn: () => toQuery(getFollowers(params)), refetchOnMount: false })
export const settingProfileQuery = () => queryOptions({ queryKey: queryKeys.settingProfile, queryFn: () => toQuery(getSettingProfile()), refetchOnMount: false })
export const settingMypageQuery = () => queryOptions({ queryKey: queryKeys.settingMypage, queryFn: () => toQuery(getSettingMypage()), refetchOnMount: false })
export const settingCustomQuery = () => queryOptions({ queryKey: queryKeys.settingCustom, queryFn: () => toQuery(getSettingCustom()), refetchOnMount: false })
export const settingNotificationQuery = () => queryOptions({ queryKey: queryKeys.settingNotification, queryFn: () => toQuery(getSettingNotification()), refetchOnMount: false })
export const paymentSubscriptionQuery = () => queryOptions({ queryKey: queryKeys.paymentSubscription, queryFn: () => toQuery(getPaymentSubscription()), refetchOnMount: false })
export const paymentPlansQuery = () => queryOptions({ queryKey: queryKeys.paymentPlans, queryFn: () => toQuery(getPaymentPlans()), refetchOnMount: false })
export const paymentSellerQuery = () => queryOptions({ queryKey: queryKeys.paymentSeller, queryFn: () => toQuery(getPaymentSeller()), refetchOnMount: false })
export const paymentPurchaseQuery = () => queryOptions({ queryKey: queryKeys.paymentPurchase, queryFn: () => toQuery(getPaymentPurchases()), refetchOnMount: false })
export const paymentSellerPurchaseQuery = () =>
  queryOptions({ queryKey: queryKeys.paymentSellerPurchase, queryFn: () => toQuery(getPaymentSellerPurchases()), refetchOnMount: false })
export const paymentMembershipQuery = (channelUlid: string) =>
  queryOptions({ queryKey: queryKeys.paymentMembership(channelUlid), queryFn: () => toQuery(getPaymentMembership(channelUlid)), refetchOnMount: false })
export const paymentMembershipJoinQuery = () =>
  queryOptions({ queryKey: queryKeys.paymentMembershipJoin, queryFn: () => toQuery(getPaymentMembershipJoins()), refetchOnMount: false })
export const paymentAdPriceQuery = (params: AdvertisePriceIn) =>
  queryOptions({ queryKey: queryKeys.paymentAdPrice(params), queryFn: () => toQuery(getPaymentAdPrice(params)), refetchOnMount: false })
export const paymentAdSharesQuery = () => queryOptions({ queryKey: queryKeys.paymentAdShares, queryFn: () => toQuery(getPaymentAdShares()), refetchOnMount: false })
export const paymentAdShareWorksQuery = (month: string) => queryOptions({ queryKey: queryKeys.paymentAdShareWorks(month), queryFn: () => toQuery(getPaymentAdShareWorks(month)) })
export const paymentAdShareChannelQuery = (channelUlid: string) =>
  queryOptions({ queryKey: queryKeys.paymentAdShareChannel(channelUlid), queryFn: () => toQuery(getPaymentAdShareChannel(channelUlid)), refetchOnMount: false })

export const manageVideosQuery = (params: VideoSearchIn) =>
  queryOptions({ queryKey: queryKeys.manageVideos(params), queryFn: () => toQuery(getVideosMe(params)), refetchOnMount: false })
export const manageAudiosQuery = (params: SearchIn) =>
  queryOptions({ queryKey: queryKeys.manageAudios(params), queryFn: () => toQuery(getAudiosMe(params)), refetchOnMount: false })
export const manageBlogsQuery = (params: SearchIn) => queryOptions({ queryKey: queryKeys.manageBlogs(params), queryFn: () => toQuery(getBlogsMe(params)), refetchOnMount: false })
export const manageComicsQuery = (params: SearchIn) =>
  queryOptions({ queryKey: queryKeys.manageComics(params), queryFn: () => toQuery(getComicsMe(params)), refetchOnMount: false })
export const managePicturesQuery = (params: SearchIn) =>
  queryOptions({ queryKey: queryKeys.managePictures(params), queryFn: () => toQuery(getPicturesMe(params)), refetchOnMount: false })
export const manageChatsQuery = (params: SearchIn) => queryOptions({ queryKey: queryKeys.manageChats(params), queryFn: () => toQuery(getChatsMe(params)), refetchOnMount: false })
export const manageAdvertisesQuery = (params: AdvertiseSearchIn) =>
  queryOptions({ queryKey: queryKeys.manageAdvertises(params), queryFn: () => toQuery(getAdvertisesMe(params)), refetchOnMount: false })

export const manageVideoQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.manageVideo(ulid), queryFn: () => toQuery(getVideoMe(ulid)), refetchOnMount: false })
export const manageAudioQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.manageAudio(ulid), queryFn: () => toQuery(getAudioMe(ulid)), refetchOnMount: false })
export const manageBlogQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.manageBlog(ulid), queryFn: () => toQuery(getBlogMe(ulid)), refetchOnMount: false })
export const manageComicQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.manageComic(ulid), queryFn: () => toQuery(getComicMe(ulid)), refetchOnMount: false })
export const managePictureQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.managePicture(ulid), queryFn: () => toQuery(getPictureMe(ulid)), refetchOnMount: false })
export const manageChatQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.manageChat(ulid), queryFn: () => toQuery(getChatMe(ulid)), refetchOnMount: false })
export const manageSeriesListQuery = (channelUlid: string) =>
  queryOptions({ queryKey: queryKeys.manageSeriesList(channelUlid), queryFn: () => toQuery(getSeriesListMe(channelUlid)), refetchOnMount: false })
export const manageSeriesQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.manageSeries(ulid), queryFn: () => toQuery(getSeriesMe(ulid)), refetchOnMount: false })
export const manageAdvertiseQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.manageAdvertise(ulid), queryFn: () => toQuery(getAdvertise(ulid)), refetchOnMount: false })
export const manageAdvertiseReportQuery = (ulid: string) => queryOptions({ queryKey: queryKeys.manageAdvertiseReport(ulid), queryFn: () => toQuery(getAdvertiseReport(ulid)) })
export const manageAnalyticsQuery = (params: AnalyticsIn) =>
  queryOptions({ queryKey: queryKeys.manageAnalytics(params), queryFn: () => toQuery(getAnalytics(params)), refetchOnMount: false })
export const manageAnalyticsCompareQuery = (params: AnalyticsCompareIn) =>
  queryOptions({ queryKey: queryKeys.manageAnalyticsCompare(params), queryFn: () => toQuery(getAnalyticsCompare(params)), refetchOnMount: false })
export const manageAnalyticsMediaQuery = (mediaType: string, ulid: string, period: AnalyticsPeriod) =>
  queryOptions({ queryKey: queryKeys.manageAnalyticsMedia(mediaType, ulid, period), queryFn: () => toQuery(getAnalyticsMedia(mediaType, ulid, period)), refetchOnMount: false })
export const manageAnalyticsAiHistoryQuery = (params: AnalyticsAiHistoryIn) =>
  queryOptions({ queryKey: queryKeys.manageAnalyticsAiHistory(params), queryFn: () => toQuery(getAnalyticsAiHistory(params)), refetchOnMount: false })
