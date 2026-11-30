const base = '/api'

// Auth
export const apiRefresh = base + '/auth/refresh'
export const apiSignup = base + '/auth/signup'
export const apiSignupEmail = base + '/auth/signup/email'
export const apiSignupVerify = base + '/auth/signup/verify'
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
export const apiUserpage = (ulid: string) => base + `/user/userpage/${ulid}`
export const apiUserpageRead = (ulid: string) => base + `/user/userpage/${ulid}/read`
export const apiUserpageMedia = (ulid: string, channelUlid: string) => base + `/user/userpage/${ulid}/media?channel_ulid=${channelUlid}`
export const apiUserPlaylists = (ulid: string) => base + `/media/playlist/user/${ulid}`
export const apiUserpageAd = (ulid: string) => base + `/user/userpage/${ulid}/advertise`

// Setting
export const apiSettingProfile = base + '/setting/profile'
export const apiSettingMypage = base + '/setting/mypage'
export const apiSettingCustom = base + '/setting/custom'
export const apiSettingCustomAi = base + '/setting/custom/ai'
export const apiSettingNotification = base + '/setting/notification'

// Payment
export const apiPaymentSubscription = base + '/payment/subscription'
export const apiPaymentPlans = base + '/payment/plans'
export const apiPaymentCheckout = base + '/payment/checkout'
export const apiPaymentCheckoutProduct = base + '/payment/checkout/product'
export const apiPaymentCheckoutAd = base + '/payment/checkout/advertise'
export const apiPaymentCheckoutMembership = base + '/payment/checkout/membership'
export const apiPaymentAdPrice = base + '/payment/advertise/price'
export const apiPaymentAdCancel = base + '/payment/advertise/cancel'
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

// Channel
export const apiChannelCreate = base + '/channel'
export const apiChannelUser = base + '/channel/user'
export const apiChannelSubscribe = base + '/channel/subscribe'
export const apiChannel = (ulid: string) => base + `/channel/${ulid}`

// Media
export const apiHome = base + '/media/home'

export const apiVideos = base + '/media/video'
export const apiVideoUpload = base + '/media/video/upload'
export const apiVideoUploadPart = base + '/media/video/upload/part'
export const apiVideoUploadComplete = base + '/media/video/upload/complete'
export const apiVideo = (ulid: string) => base + `/media/video/${ulid}`

export const apiAudios = base + '/media/audio'
export const apiAudio = (ulid: string) => base + `/media/audio/${ulid}`
export const apiHires = (ulid: string) => base + `/media/audio/${ulid}/hires`

export const apiBlogs = base + '/media/blog'
export const apiBlog = (ulid: string) => base + `/media/blog/${ulid}`

export const apiComics = base + '/media/comic'
export const apiComic = (ulid: string) => base + `/media/comic/${ulid}`

export const apiPictures = base + '/media/picture'
export const apiPicture = (ulid: string) => base + `/media/picture/${ulid}`
export const apiPictureUrl = (ulid: string) => base + `/media/picture/${ulid}/url`

export const apiChats = base + '/media/chat'
export const apiChat = (ulid: string) => base + `/media/chat/${ulid}`

export const apiMediaRead = base + '/media/read'
export const apiMediaWatch = base + '/media/watch'
export const apiMediaCategory = base + '/media/category'
export const apiMediaHashtag = base + '/media/hashtag'

export const apiComments = base + '/media/comment'
export const apiComment = (ulid: string) => base + `/media/comment/${ulid}`

export const apiMessages = base + '/media/message'
export const apiMessageLinks = base + '/media/message/link'
export const apiMessageAi = base + '/media/message/ai'
export const apiMessage = (ulid: string) => base + `/media/message/${ulid}`
export const apiMessageReaction = (ulid: string) => base + `/media/message/${ulid}/reaction`
export const apiMessagePollVote = (ulid: string) => base + `/media/message/${ulid}/poll/vote`
export const apiMessagePollClose = (ulid: string) => base + `/media/message/${ulid}/poll/close`

export const apiSeriesList = (ulid: string) => base + `/media/series/channel/${ulid}`
export const apiSeries = (ulid: string) => base + `/media/series/${ulid}`

export const apiPlaylists = base + '/media/playlist'
export const apiPlaylist = (ulid: string) => base + `/media/playlist/${ulid}`
export const apiPlaylistAudio = (ulid: string) => base + `/media/playlist/${ulid}/audio`
export const apiPlaylistAudioDelete = (ulid: string, audioUlid: string) => base + `/media/playlist/${ulid}/audio/${audioUlid}`

export const apiWatchLater = base + '/media/watch-later'

export const apiRelation = (mediaType: string, ulid: string) => base + `/media/relation/${mediaType}/${ulid}`
export const apiRelationChildren = (mediaType: string, ulid: string) => base + `/media/relation/${mediaType}/${ulid}/children`

// Manage
export const apiManageVideos = base + '/manage/media/video'
export const apiManageVideo = (ulid: string) => base + `/manage/media/video/${ulid}`

export const apiManageAudios = base + '/manage/media/audio'
export const apiManageAudio = (ulid: string) => base + `/manage/media/audio/${ulid}`
export const apiManageHires = (ulid: string) => base + `/manage/media/audio/${ulid}/hires`

export const apiManageBlogs = base + '/manage/media/blog'
export const apiManageBlog = (ulid: string) => base + `/manage/media/blog/${ulid}`

export const apiManageComics = base + '/manage/media/comic'
export const apiManageComic = (ulid: string) => base + `/manage/media/comic/${ulid}`

export const apiManagePictures = base + '/manage/media/picture'
export const apiManagePicture = (ulid: string) => base + `/manage/media/picture/${ulid}`

export const apiManageChats = base + '/manage/media/chat'
export const apiManageChat = (ulid: string) => base + `/manage/media/chat/${ulid}`

export const apiManageSeriesList = base + '/manage/series'
export const apiManageSeries = (ulid: string) => base + `/manage/series/${ulid}`

export const apiManageRelation = (mediaType: string, ulid: string) => base + `/manage/relation/${mediaType}/${ulid}`
export const apiManageRelationChild = (mediaType: string, ulid: string, childType: string, childUlid: string) => base + `/manage/relation/${mediaType}/${ulid}/children/${childType}/${childUlid}`

export const apiManageAds = base + '/manage/advertise'
export const apiManageAd = (ulid: string) => base + `/manage/advertise/${ulid}`

export const apiManageAnalytics = base + '/manage/analytics'
export const apiManageAnalyticsMedia = (mediaType: string, ulid: string) => base + `/manage/analytics/${mediaType}/${ulid}`

export const apiAdGlobal = base + '/advertise/global'
export const apiAdUser = (ulid: string) => base + `/advertise/user/${ulid}`
export const apiAdRead = (ulid: string) => base + `/advertise/${ulid}/read`

// 外部API
export const apiAddress = base + '/search'
