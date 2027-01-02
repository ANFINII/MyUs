const base = '/api'

// Auth
export const apiSignup = base + '/auth/signup'
export const apiSignupEmail = base + '/auth/signup/email'
export const apiSignupVerify = base + '/auth/signup/verify'
export const apiRefresh = base + '/auth/refresh'
export const apiLogin = base + '/auth/login'
export const apiLogout = base + '/auth/logout'
export const apiEmailChange = base + '/auth/email/change'
export const apiEmailChangeSend = base + '/auth/email/change/send'
export const apiPasswordChange = base + '/auth/password/change'
export const apiPasswordReset = base + '/auth/password/reset'
export const apiPasswordResetEmail = base + '/auth/password/reset/email'
export const apiPasswordResetVerify = base + '/auth/password/reset/verify'
export const apiWithdrawal = base + '/auth/withdrawal'

// User
export const apiUserMe = base + '/user/me'
export const apiSearchTags = base + '/user/search_tag'
export const apiFollow = base + '/user/follow'
export const apiFollowers = base + '/user/followers'
export const apiFollowees = base + '/user/followees'
export const apiNotifications = base + '/user/notification'

// Userpage
export const apiUserpage = (ulid: string) => base + `/userpage/${ulid}`
export const apiUserpageView = (ulid: string) => base + `/userpage/${ulid}/view`
export const apiUserpageMedia = (ulid: string) => base + `/userpage/${ulid}/media`
export const apiUserpageAdvertises = (ulid: string) => base + `/userpage/${ulid}/advertise`

// Channel
export const apiChannels = base + '/channel'
export const apiChannel = (ulid: string) => base + `/channel/${ulid}`
export const apiChannelArchive = (ulid: string) => base + `/channel/${ulid}/archive`
export const apiChannelSubscribe = base + '/channel/subscribe'

// Live
export const apiLives = base + '/live'
export const apiLiveMe = (ulid: string) => base + `/live/${ulid}/me`
export const apiLive = (ulid: string) => base + `/live/${ulid}`
export const apiLiveKey = (ulid: string) => base + `/live/${ulid}/key`
export const apiLiveConfig = base + '/live/config'

// Quip
export const apiQuips = base + '/quip'
export const apiQuipTimeline = base + '/quip/timeline'
export const apiQuipTrend = base + '/quip/trend'
export const apiQuipHashtagTrend = base + '/quip/hashtag/trend'
export const apiQuipBookmarks = base + '/quip/bookmark'
export const apiQuip = (ulid: string) => base + `/quip/${ulid}`
export const apiQuipNotes = (ulid: string) => base + `/quip/${ulid}/note`
export const apiQuipNote = (ulid: string, noteUlid: string) => base + `/quip/${ulid}/note/${noteUlid}`
export const apiQuipRepost = (ulid: string) => base + `/quip/${ulid}/repost`
export const apiQuipPin = (ulid: string) => base + `/quip/${ulid}/pin`
export const apiQuipBookmark = (ulid: string) => base + `/quip/${ulid}/bookmark`

// Payment
export const apiPaymentPlans = base + '/payment/plan'
export const apiPaymentSubscriptionCheckout = base + '/payment/subscription/checkout'
export const apiPaymentSubscription = base + '/payment/subscription'
export const apiPaymentSubscriptionCancel = base + '/payment/subscription/cancel'
export const apiPaymentMethod = base + '/payment/method'
export const apiPaymentProductCheckout = base + '/payment/product/checkout'
export const apiPaymentMembership = base + '/payment/membership'
export const apiPaymentMembershipJoin = base + '/payment/membership/join'
export const apiPaymentMembershipCheckout = base + '/payment/membership/checkout'
export const apiPaymentMembershipCancel = base + '/payment/membership/cancel'
export const apiPaymentAdPrice = base + '/payment/advertise/price'
export const apiPaymentAdCheckout = base + '/payment/advertise/checkout'
export const apiPaymentAdShares = base + '/payment/advertise/share'
export const apiPaymentAdShareWorks = base + '/payment/advertise/share/work'
export const apiPaymentAdShareChannel = base + '/payment/advertise/share/channel'
export const apiPaymentSeller = base + '/payment/seller'
export const apiPaymentSellerOnboard = base + '/payment/seller/onboard'
export const apiPaymentSellerSales = base + '/payment/seller/sale'
export const apiPaymentSellerPurchase = base + '/payment/seller/purchase'
export const apiPaymentPurchase = base + '/payment/purchase'

// Advertise
export const apiAdvertisesMe = base + '/advertise/me'
export const apiAdvertisesPersonal = (ulid: string) => base + `/advertise/personal/${ulid}`
export const apiAdvertisesGlobal = base + '/advertise/global'
export const apiAdvertises = base + '/advertise'
export const apiAdvertise = (ulid: string) => base + `/advertise/${ulid}`
export const apiAdvertiseCancel = (ulid: string) => base + `/advertise/${ulid}/cancel`
export const apiAdvertiseView = (ulid: string) => base + `/advertise/${ulid}/view`
export const apiAdvertiseLog = (ulid: string) => base + `/advertise/${ulid}/log`
export const apiAdvertiseReport = (ulid: string) => base + `/advertise/${ulid}/report`

// Analytics
export const apiAnalytics = base + '/analytics'
export const apiAnalyticsCompare = base + '/analytics/compare'
export const apiAnalyticsMedia = (mediaType: string, ulid: string) => base + `/analytics/${mediaType}/${ulid}`
export const apiAnalyticsCompareAi = base + '/analytics/compare/ai'
export const apiAnalyticsMediaAi = (mediaType: string, ulid: string) => base + `/analytics/${mediaType}/${ulid}/ai`
export const apiAnalyticsWatch = base + '/analytics/watch'
export const apiAnalyticsImpression = base + '/analytics/impression'
export const apiAnalyticsAi = base + '/analytics/ai'
export const apiAnalyticsAiHistory = base + '/analytics/ai/history'
export const apiAnalyticsAiHistoryItem = (ulid: string) => base + `/analytics/ai/history/${ulid}`

// Setting
export const apiSettingProfile = base + '/setting/profile'
export const apiSettingMypage = base + '/setting/mypage'
export const apiSettingCustom = base + '/setting/custom'
export const apiSettingCustomAi = base + '/setting/custom/ai'
export const apiSettingNotification = base + '/setting/notification'

// Media
export const apiHome = base + '/media/home'
export const apiRanking = base + '/media/ranking'
export const apiMediaLink = base + '/media/link'
export const apiMediaView = base + '/media/view'

export const apiVideosMe = base + '/media/video/me'
export const apiVideoMe = (ulid: string) => base + `/media/video/me/${ulid}`
export const apiVideos = base + '/media/video'
export const apiVideo = (ulid: string) => base + `/media/video/${ulid}`
export const apiVideoUpload = base + '/media/video/upload'
export const apiVideoUploadPart = base + '/media/video/upload/part'

export const apiAudiosMe = base + '/media/audio/me'
export const apiAudioMe = (ulid: string) => base + `/media/audio/me/${ulid}`
export const apiAudios = base + '/media/audio'
export const apiAudio = (ulid: string) => base + `/media/audio/${ulid}`
export const apiHiresList = base + '/media/audio/hires'
export const apiHires = (ulid: string) => base + `/media/audio/${ulid}/hires`
export const apiHiresDownloadUrl = (ulid: string) => base + `/media/audio/${ulid}/hires/download`

export const apiBlogsMe = base + '/media/blog/me'
export const apiBlogMe = (ulid: string) => base + `/media/blog/me/${ulid}`
export const apiBlogs = base + '/media/blog'
export const apiBlog = (ulid: string) => base + `/media/blog/${ulid}`
export const apiBlogAiProofread = base + '/media/blog/ai/proofread'
export const apiBlogAiFormat = base + '/media/blog/ai/format'
export const apiBlogAiDesign = base + '/media/blog/ai/design'
export const apiBlogAiTitle = base + '/media/blog/ai/title'
export const apiBlogAiWrite = base + '/media/blog/ai/write'

export const apiComicsMe = base + '/media/comic/me'
export const apiComicMe = (ulid: string) => base + `/media/comic/me/${ulid}`
export const apiComics = base + '/media/comic'
export const apiComic = (ulid: string) => base + `/media/comic/${ulid}`

export const apiPicturesMe = base + '/media/picture/me'
export const apiPictureMe = (ulid: string) => base + `/media/picture/me/${ulid}`
export const apiPictures = base + '/media/picture'
export const apiPicture = (ulid: string) => base + `/media/picture/${ulid}`
export const apiPictureDownloadUrl = (ulid: string) => base + `/media/picture/${ulid}/download`

export const apiChatsMe = base + '/media/chat/me'
export const apiChatMe = (ulid: string) => base + `/media/chat/me/${ulid}`
export const apiChats = base + '/media/chat'
export const apiChat = (ulid: string) => base + `/media/chat/${ulid}`

// Metadata
export const apiCategories = base + '/media/metadata/category'
export const apiHashtags = base + '/media/metadata/hashtag'

export const apiRelation = (mediaType: string, ulid: string) => base + `/media/metadata/relation/${mediaType}/${ulid}`
export const apiRelationChildren = (mediaType: string, ulid: string) => base + `/media/metadata/relation/${mediaType}/${ulid}/children`
export const apiRelationChild = (mediaType: string, ulid: string, childType: string, childUlid: string) =>
  base + `/media/metadata/relation/${mediaType}/${ulid}/children/${childType}/${childUlid}`

// Interaction
export const apiLikeMedia = base + '/media/interaction/like/media'
export const apiLikeComment = base + '/media/interaction/like/comment'
export const apiLikeQuip = base + '/media/interaction/like/quip'

export const apiComments = base + '/media/interaction/comment'
export const apiComment = (ulid: string) => base + `/media/interaction/comment/${ulid}`
export const apiCommentPin = (ulid: string) => base + `/media/interaction/comment/${ulid}/pin`

export const apiMessages = base + '/media/interaction/message'
export const apiMessage = (ulid: string) => base + `/media/interaction/message/${ulid}`
export const apiMessageReaction = (ulid: string) => base + `/media/interaction/message/${ulid}/reaction`
export const apiMessagePollVote = (ulid: string) => base + `/media/interaction/message/${ulid}/poll/vote`
export const apiMessagePollClose = (ulid: string) => base + `/media/interaction/message/${ulid}/poll/close`
export const apiMessageLinks = base + '/media/interaction/message/link'
export const apiMessageAi = base + '/media/interaction/message/ai'

// Collection
export const apiSeriesListMe = base + '/media/collection/series/me'
export const apiSeriesMe = (ulid: string) => base + `/media/collection/series/me/${ulid}`
export const apiSeriesList = base + '/media/collection/series'
export const apiSeries = (ulid: string) => base + `/media/collection/series/${ulid}`

export const apiPlaylistsMe = base + '/media/collection/playlist/me'
export const apiPlaylists = base + '/media/collection/playlist'
export const apiPlaylist = (ulid: string) => base + `/media/collection/playlist/${ulid}`
export const apiPlaylistAudios = (ulid: string) => base + `/media/collection/playlist/${ulid}/audio`
export const apiPlaylistAudio = (ulid: string, audioUlid: string) => base + `/media/collection/playlist/${ulid}/audio/${audioUlid}`

export const apiWatchLater = base + '/media/collection/watch-later'
export const apiWatchHistory = base + '/media/collection/watch-history'

// 外部API
export const apiAddress = base + '/search'
