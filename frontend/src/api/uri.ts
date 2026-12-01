const base = '/api'

// Auth
export const apiSignup = base + '/auth/signup'
export const apiSignupEmail = base + '/auth/signup/email'
export const apiSignupVerify = base + '/auth/signup/verify'
export const apiRefresh = base + '/auth/refresh'
export const apiLogin = base + '/auth/login'
export const apiLogout = base + '/auth/logout'
export const apiPasswordChange = base + '/auth/password/change'
export const apiPasswordReset = base + '/auth/password/reset'
export const apiPasswordResetEmail = base + '/auth/password/reset/email'
export const apiPasswordResetVerify = base + '/auth/password/reset/verify'
export const apiWithdrawal = base + '/auth/withdrawal'

// User
export const apiUser = base + '/user/me'
export const apiSearchTag = base + '/user/search_tag'
export const apiFollowers = base + '/user/followers'
export const apiFollowees = base + '/user/followees'
export const apiFollow = base + '/user/follow'
export const apiLikeMedia = base + '/user/like/media'
export const apiLikeComment = base + '/user/like/comment'
export const apiNotification = base + '/user/notification'
export const apiNotificationConfirmed = base + '/user/notification/confirmed'
export const apiNotificationDeleted = base + '/user/notification/deleted'

// Userpage
export const apiUserpage = (ulid: string) => base + `/user/userpage/${ulid}`
export const apiUserpageView = (ulid: string) => base + `/user/userpage/${ulid}/view`
export const apiUserpageMedia = (ulid: string, channelUlid: string) => base + `/user/userpage/${ulid}/media?channel_ulid=${channelUlid}`
export const apiUserpageAdvertise = (ulid: string) => base + `/user/userpage/${ulid}/advertise`

// Channel
export const apiChannelCreate = base + '/channel'
export const apiChannel = (ulid: string) => base + `/channel/${ulid}`
export const apiChannelUser = base + '/channel/user'
export const apiChannelSubscribe = base + '/channel/subscribe'

// Payment
export const apiPaymentSubscription = base + '/payment/subscription'
export const apiPaymentPlans = base + '/payment/plans'
export const apiPaymentCheckout = base + '/payment/checkout'
export const apiPaymentCheckoutProduct = base + '/payment/checkout/product'
export const apiPaymentCheckoutAdvertise = base + '/payment/checkout/advertise'
export const apiPaymentCheckoutMembership = base + '/payment/checkout/membership'
export const apiPaymentAdvertisePrice = base + '/payment/advertise/price'
export const apiPaymentAdvertiseCancel = base + '/payment/advertise/cancel'
export const apiPaymentCancel = base + '/payment/cancel'
export const apiPaymentCancelRevoke = base + '/payment/cancel/revoke'
export const apiPaymentChange = base + '/payment/change'
export const apiPaymentMethod = base + '/payment/method'
export const apiPaymentSeller = base + '/payment/seller'
export const apiPaymentSellerOnboard = base + '/payment/seller/onboard'
export const apiPaymentSellerSales = base + '/payment/seller/sales'
export const apiPaymentMembership = base + '/payment/membership'
export const apiPaymentMembershipDelete = base + '/payment/membership/delete'
export const apiPaymentMembershipCancel = base + '/payment/membership/cancel'

// Advertise
export const apiAdvertisesMe = base + '/advertise/me'
export const apiAdvertiseMe = (ulid: string) => base + `/advertise/me/${ulid}`
export const apiAdvertises = base + '/advertise'
export const apiAdvertise = (ulid: string) => base + `/advertise/${ulid}`
export const apiAdvertiseGlobal = base + '/advertise/global'
export const apiAdvertiseUser = (ulid: string) => base + `/advertise/user/${ulid}`
export const apiAdvertiseView = (ulid: string) => base + `/advertise/${ulid}/view`

// Analytics
export const apiAnalytics = base + '/analytics'
export const apiAnalyticsMedia = (mediaType: string, ulid: string) => base + `/analytics/${mediaType}/${ulid}`
export const apiAnalyticsWatch = base + '/analytics/watch'

// Setting
export const apiSettingProfile = base + '/setting/profile'
export const apiSettingMypage = base + '/setting/mypage'
export const apiSettingCustom = base + '/setting/custom'
export const apiSettingCustomAi = base + '/setting/custom/ai'
export const apiSettingNotification = base + '/setting/notification'

// Media
export const apiHome = base + '/media/home'

export const apiVideosMe = base + '/media/video/me'
export const apiVideoMe = (ulid: string) => base + `/media/video/me/${ulid}`
export const apiVideos = base + '/media/video'
export const apiVideo = (ulid: string) => base + `/media/video/${ulid}`
export const apiVideoUpload = base + '/media/video/upload'
export const apiVideoUploadPart = base + '/media/video/upload/part'
export const apiVideoUploadComplete = base + '/media/video/upload/complete'

export const apiAudiosMe = base + '/media/audio/me'
export const apiAudioMe = (ulid: string) => base + `/media/audio/me/${ulid}`
export const apiAudios = base + '/media/audio'
export const apiAudio = (ulid: string) => base + `/media/audio/${ulid}`
export const apiHires = (ulid: string) => base + `/media/audio/${ulid}/hires`

export const apiBlogsMe = base + '/media/blog/me'
export const apiBlogMe = (ulid: string) => base + `/media/blog/me/${ulid}`
export const apiBlogs = base + '/media/blog'
export const apiBlog = (ulid: string) => base + `/media/blog/${ulid}`

export const apiComicsMe = base + '/media/comic/me'
export const apiComicMe = (ulid: string) => base + `/media/comic/me/${ulid}`
export const apiComics = base + '/media/comic'
export const apiComic = (ulid: string) => base + `/media/comic/${ulid}`

export const apiPicturesMe = base + '/media/picture/me'
export const apiPictureMe = (ulid: string) => base + `/media/picture/me/${ulid}`
export const apiPictures = base + '/media/picture'
export const apiPicture = (ulid: string) => base + `/media/picture/${ulid}`
export const apiPictureUrl = (ulid: string) => base + `/media/picture/${ulid}/url`

export const apiChatsMe = base + '/media/chat/me'
export const apiChatMe = (ulid: string) => base + `/media/chat/me/${ulid}`
export const apiChats = base + '/media/chat'
export const apiChat = (ulid: string) => base + `/media/chat/${ulid}`

export const apiMediaView = base + '/media/view'

// Metadata
export const apiCategory = base + '/media/metadata/category'
export const apiHashtag = base + '/media/metadata/hashtag'

export const apiRelation = (mediaType: string, ulid: string) => base + `/media/metadata/relation/${mediaType}/${ulid}`
export const apiRelationChildren = (mediaType: string, ulid: string) => base + `/media/metadata/relation/${mediaType}/${ulid}/children`
export const apiRelationChild = (mediaType: string, ulid: string, childType: string, childUlid: string) =>
  base + `/media/metadata/relation/${mediaType}/${ulid}/children/${childType}/${childUlid}`

// Interaction
export const apiComments = base + '/media/interaction/comment'
export const apiComment = (ulid: string) => base + `/media/interaction/comment/${ulid}`

export const apiMessages = base + '/media/interaction/message'
export const apiMessage = (ulid: string) => base + `/media/interaction/message/${ulid}`
export const apiMessageLinks = base + '/media/interaction/message/link'
export const apiMessageAi = base + '/media/interaction/message/ai'
export const apiMessageReaction = (ulid: string) => base + `/media/interaction/message/${ulid}/reaction`
export const apiMessagePollVote = (ulid: string) => base + `/media/interaction/message/${ulid}/poll/vote`
export const apiMessagePollClose = (ulid: string) => base + `/media/interaction/message/${ulid}/poll/close`

// Collection
export const apiSeriesListMe = base + '/media/collection/series/me'
export const apiSeriesMe = (ulid: string) => base + `/media/collection/series/me/${ulid}`
export const apiSeriesList = base + '/media/collection/series'
export const apiSeriesChannel = (ulid: string) => base + `/media/collection/series/channel/${ulid}`
export const apiSeries = (ulid: string) => base + `/media/collection/series/${ulid}`

export const apiPlaylists = base + '/media/collection/playlist'
export const apiPlaylist = (ulid: string) => base + `/media/collection/playlist/${ulid}`
export const apiPlaylistAudios = (ulid: string) => base + `/media/collection/playlist/${ulid}/audio`
export const apiPlaylistAudio = (ulid: string, audioUlid: string) => base + `/media/collection/playlist/${ulid}/audio/${audioUlid}`
export const apiPlaylistUser = (ulid: string) => base + `/media/collection/playlist/user/${ulid}`

export const apiWatchLater = base + '/media/collection/watch-later'

// 外部API
export const apiAddress = base + '/search'
