# API の一覧

BE の router と FE の `api/internal` の関数の対応。

- API を押すと `docs/openapi.json` のスキーマが開く。router・schema を変えたら `python manage.py export_openapi` で書き出し直す
- 並びは [order.md](order.md)、メソッドの名前は [backend.md](backend.md)、FE の型は [frontend.md](frontend.md)
- FE が「なし」のメソッドは要らない。理由を書いたものは除く
- WebSocket `ws/chat/detail/<ulid>` は載せない

## AuthAPI

`adapter/inbound/auth/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get` | GET | `/api/auth` | なし（BE どうしの通信で使う） |
| `refresh` | POST | `/api/auth/refresh` | なし（`lib/axios/refresh.ts` から呼ぶ） |
| `signup_email` | POST | `/api/auth/signup/email` | `postSignupEmail`（auth.ts） |
| `signup_verify` | GET | `/api/auth/signup/verify` | `getSignupVerify`（auth.ts） |
| `signup` | POST | `/api/auth/signup` | `postSignup`（auth.ts） |
| `login` | POST | `/api/auth/login` | `postLogin`（auth.ts） |
| `logout` | POST | `/api/auth/logout` | `postLogout`（auth.ts） |
| `update_password` | POST | `/api/auth/password/change` | `postPasswordChange`（auth.ts） |
| `reset_password_email` | POST | `/api/auth/password/reset/email` | `postPasswordResetEmail`（auth.ts） |
| `reset_password_verify` | GET | `/api/auth/password/reset/verify` | `getPasswordResetVerify`（auth.ts） |
| `reset_password` | POST | `/api/auth/password/reset` | `postPasswordReset`（auth.ts） |
| `withdrawal` | POST | `/api/auth/withdrawal` | `postWithdrawal`（auth.ts） |

## UserAPI

`adapter/inbound/user/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get_me` | GET | `/api/user/me` | `getUserMe`（user.ts） |
| `list_search_tag` | GET | `/api/user/search_tag` | `getSearchTags`（user.ts） |
| `update_search_tag` | PUT | `/api/user/search_tag` | `putSearchTags`（user.ts） |
| `save_follow` | POST | `/api/user/follow` | `postFollow`（user.ts） |
| `list_follower` | GET | `/api/user/followers` | `getFollowers`（user.ts） |
| `list_followee` | GET | `/api/user/followees` | `getFollowees`（user.ts） |
| `list_notification` | GET | `/api/user/notification` | `getNotifications`（user.ts） |
| `update_notification` | PUT | `/api/user/notification` | `putNotification`（user.ts） |
| `delete_notification` | DELETE | `/api/user/notification` | `deleteNotification`（user.ts） |

## SettingProfileAPI

`adapter/inbound/setting/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get` | GET | `/api/setting/profile` | `getSettingProfile`（setting.ts） |
| `update` | PUT | `/api/setting/profile` | `putSettingProfile`（setting.ts） |

## SettingMypageAPI

`adapter/inbound/setting/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get` | GET | `/api/setting/mypage` | `getSettingMypage`（setting.ts） |
| `update` | PUT | `/api/setting/mypage` | `putSettingMypage`（setting.ts） |

## SettingCustomAPI

`adapter/inbound/setting/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get` | GET | `/api/setting/custom` | `getSettingCustom`（setting.ts） |
| `update` | PUT | `/api/setting/custom` | `putSettingCustom`（setting.ts） |
| `update_ai` | PUT | `/api/setting/custom/ai` | `putSettingCustomAi`（setting.ts） |
| `delete_ai` | DELETE | `/api/setting/custom/ai` | `deleteSettingCustomAi`（setting.ts） |

## SettingNotificationAPI

`adapter/inbound/setting/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get` | GET | `/api/setting/notification` | `getSettingNotification`（setting.ts） |
| `update` | PUT | `/api/setting/notification` | `putSettingNotification`（setting.ts） |

## ChannelAPI

`adapter/inbound/channel/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/channel` | `postChannel`（channel.ts） |
| `list` | GET | `/api/channel` | `getChannels`（channel.ts） |
| `update` | PUT | `/api/channel/{ulid}` | `putChannel`（channel.ts） |
| `archive` | PUT | `/api/channel/{ulid}/archive` | `putChannelArchive`（channel.ts） |
| `save_subscribe` | POST | `/api/channel/subscribe` | `postChannelSubscribe`（channel.ts） |
| `list_subscribe` | GET | `/api/channel/subscribe` | `getChannelSubscribe`（channel.ts） |

## UserpageAPI

`adapter/inbound/userpage/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get` | GET | `/api/user/userpage/{ulid}` | `getUserpage`（user.ts） |
| `list_media` | GET | `/api/user/userpage/{ulid}/media` | `getUserpageMedia`（user.ts） |
| `list_advertise` | GET | `/api/user/userpage/{ulid}/advertise` | `getUserpageAdvertises`（user.ts） |
| `create_view` | POST | `/api/user/userpage/{ulid}/view` | `postUserpageView`（user.ts） |

## HomeAPI

`adapter/inbound/media/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get` | GET | `/api/media/home` | `getHome`（media/list.ts） |

## MediaViewAPI

`adapter/inbound/media/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/media/view` | `postMediaView`（media/common.ts） |

## VideoAPI

`adapter/inbound/media/main/video/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/media/video` | `postVideo`（media/create.ts） |
| `list_me` | GET | `/api/media/video/me` | `getVideosMe`（media/list.ts） |
| `get_me` | GET | `/api/media/video/me/{ulid}` | `getVideoMe`（media/detail.ts） |
| `list` | GET | `/api/media/video` | `getVideos`（media/list.ts） |
| `get` | GET | `/api/media/video/{ulid}` | `getVideo`（media/detail.ts） |
| `update` | PUT | `/api/media/video/{ulid}` | `putVideo`（media/update.ts） |
| `delete` | DELETE | `/api/media/video` | `deleteVideos`（media/delete.ts） |
| `create_upload` | POST | `/api/media/video/upload` | `postVideoUpload`（media/upload.ts） |
| `create_upload_part` | POST | `/api/media/video/upload/part` | `postVideoUploadPart`（media/upload.ts） |

- 返された署名付き URL への PUT は BE の API ではなく、FE だけの `putVideoUploadPart`（media/upload.ts）で送る

## AudioAPI

`adapter/inbound/media/main/audio/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/media/audio` | `postAudio`（media/create.ts） |
| `list_me` | GET | `/api/media/audio/me` | `getAudiosMe`（media/list.ts） |
| `get_me` | GET | `/api/media/audio/me/{ulid}` | `getAudioMe`（media/detail.ts） |
| `list` | GET | `/api/media/audio` | `getAudios`（media/list.ts） |
| `get` | GET | `/api/media/audio/{ulid}` | `getAudio`（media/detail.ts） |
| `update` | PUT | `/api/media/audio/{ulid}` | `putAudio`（media/update.ts） |
| `delete` | DELETE | `/api/media/audio` | `deleteAudios`（media/delete.ts） |
| `get_hires` | GET | `/api/media/audio/{ulid}/hires` | `getHires`（media/common.ts） |
| `update_hires` | PUT | `/api/media/audio/{ulid}/hires` | `putHires`（media/update.ts） |
| `delete_hires` | DELETE | `/api/media/audio/{ulid}/hires` | `deleteHires`（media/delete.ts） |

## BlogAPI

`adapter/inbound/media/main/blog/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/media/blog` | `postBlog`（media/create.ts） |
| `list_me` | GET | `/api/media/blog/me` | `getBlogsMe`（media/list.ts） |
| `get_me` | GET | `/api/media/blog/me/{ulid}` | `getBlogMe`（media/detail.ts） |
| `list` | GET | `/api/media/blog` | `getBlogs`（media/list.ts） |
| `get` | GET | `/api/media/blog/{ulid}` | `getBlog`（media/detail.ts） |
| `update` | PUT | `/api/media/blog/{ulid}` | `putBlog`（media/update.ts） |
| `delete` | DELETE | `/api/media/blog` | `deleteBlogs`（media/delete.ts） |

## ComicAPI

`adapter/inbound/media/main/comic/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/media/comic` | `postComic`（media/create.ts） |
| `list_me` | GET | `/api/media/comic/me` | `getComicsMe`（media/list.ts） |
| `get_me` | GET | `/api/media/comic/me/{ulid}` | `getComicMe`（media/detail.ts） |
| `list` | GET | `/api/media/comic` | `getComics`（media/list.ts） |
| `get` | GET | `/api/media/comic/{ulid}` | `getComic`（media/detail.ts） |
| `update` | PUT | `/api/media/comic/{ulid}` | `putComic`（media/update.ts） |
| `delete` | DELETE | `/api/media/comic` | `deleteComics`（media/delete.ts） |

## PictureAPI

`adapter/inbound/media/main/picture/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/media/picture` | `postPicture`（media/create.ts） |
| `list_me` | GET | `/api/media/picture/me` | `getPicturesMe`（media/list.ts） |
| `get_me` | GET | `/api/media/picture/me/{ulid}` | `getPictureMe`（media/detail.ts） |
| `list` | GET | `/api/media/picture` | `getPictures`（media/list.ts） |
| `get` | GET | `/api/media/picture/{ulid}` | `getPicture`（media/detail.ts） |
| `update` | PUT | `/api/media/picture/{ulid}` | `putPicture`（media/update.ts） |
| `delete` | DELETE | `/api/media/picture` | `deletePictures`（media/delete.ts） |
| `get_url` | GET | `/api/media/picture/{ulid}/url` | `getPictureUrl`（media/common.ts） |

## ChatAPI

`adapter/inbound/media/main/chat/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/media/chat` | `postChat`（media/create.ts） |
| `list_me` | GET | `/api/media/chat/me` | `getChatsMe`（media/list.ts） |
| `get_me` | GET | `/api/media/chat/me/{ulid}` | `getChatMe`（media/detail.ts） |
| `list` | GET | `/api/media/chat` | `getChats`（media/list.ts） |
| `get` | GET | `/api/media/chat/{ulid}` | `getChat`（media/detail.ts） |
| `update` | PUT | `/api/media/chat/{ulid}` | `putChat`（media/update.ts） |
| `delete` | DELETE | `/api/media/chat` | `deleteChats`（media/delete.ts） |

## CategoryAPI

`adapter/inbound/media/metadata/category/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `list` | GET | `/api/media/metadata/category` | `getCategories`（category.ts） |

## HashtagAPI

`adapter/inbound/media/metadata/hashtag/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `list` | GET | `/api/media/metadata/hashtag` | `getHashtags`（hashtag.ts） |
| `update` | PUT | `/api/media/metadata/hashtag` | `putHashtags`（hashtag.ts） |

## RelationAPI

`adapter/inbound/media/metadata/relation/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get` | GET | `/api/media/metadata/relation/{media_type}/{ulid}` | `getRelation`（relation.ts） |
| `update` | PUT | `/api/media/metadata/relation/{media_type}/{ulid}` | `putRelation`（relation.ts） |
| `list_child` | GET | `/api/media/metadata/relation/{media_type}/{ulid}/children` | `getRelationChildren`（relation.ts） |
| `delete_child` | DELETE | `/api/media/metadata/relation/{media_type}/{ulid}/children/{child_type}/{child_ulid}` | `deleteRelationChild`（relation.ts） |

## SeriesAPI

`adapter/inbound/media/collection/series/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/media/collection/series` | `postSeries`（series.ts） |
| `list_me` | GET | `/api/media/collection/series/me` | `getSeriesListMe`（series.ts） |
| `get_me` | GET | `/api/media/collection/series/me/{ulid}` | `getSeriesMe`（series.ts） |
| `list` | GET | `/api/media/collection/series` | `getSeriesList`（series.ts） |
| `get` | GET | `/api/media/collection/series/{ulid}` | `getSeries`（series.ts） |
| `update` | PUT | `/api/media/collection/series/{ulid}` | `putSeries`（series.ts） |
| `delete` | DELETE | `/api/media/collection/series/{ulid}` | `deleteSeries`（series.ts） |

## PlaylistAPI

`adapter/inbound/media/collection/playlist/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/media/collection/playlist` | `postPlaylist`（playlist.ts） |
| `list_me` | GET | `/api/media/collection/playlist/me` | `getPlaylistsMe`（playlist.ts） |
| `list` | GET | `/api/media/collection/playlist` | `getPlaylists`（playlist.ts） |
| `get` | GET | `/api/media/collection/playlist/{ulid}` | `getPlaylist`（playlist.ts） |
| `update` | PUT | `/api/media/collection/playlist/{ulid}` | `putPlaylist`（playlist.ts） |
| `delete` | DELETE | `/api/media/collection/playlist/{ulid}` | `deletePlaylist`（playlist.ts） |
| `create_audio` | POST | `/api/media/collection/playlist/{ulid}/audio` | `postPlaylistAudio`（playlist.ts） |
| `delete_audio` | DELETE | `/api/media/collection/playlist/{ulid}/audio/{audio_ulid}` | `deletePlaylistAudio`（playlist.ts） |

## WatchLaterAPI

`adapter/inbound/media/collection/watch_later/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/media/collection/watch-later` | `postWatchLater`（media/common.ts） |
| `list` | GET | `/api/media/collection/watch-later` | `getWatchLater`（media/common.ts） |

## WatchHistoryAPI

`adapter/inbound/media/collection/watch_history/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `list` | GET | `/api/media/collection/watch-history` | `getWatchHistory`（media/common.ts） |
| `delete` | DELETE | `/api/media/collection/watch-history` | `deleteWatchHistory`（media/common.ts） |

## LikeAPI

`adapter/inbound/media/interaction/like/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `save_media` | POST | `/api/media/interaction/like/media` | `postLikeMedia`（like.ts） |
| `save_comment` | POST | `/api/media/interaction/like/comment` | `postLikeComment`（like.ts） |

## CommentAPI

`adapter/inbound/media/interaction/comment/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/media/interaction/comment` | `postComment`（comment.ts） |
| `update` | PUT | `/api/media/interaction/comment/{comment_ulid}` | `putComment`（comment.ts） |
| `delete` | DELETE | `/api/media/interaction/comment/{comment_ulid}` | `deleteComment`（comment.ts） |

## MessageAPI

`adapter/inbound/media/interaction/message/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/media/interaction/message` | `postMessage`（message.ts） |
| `list_reply` | GET | `/api/media/interaction/message/{message_ulid}` | `getMessageReplies`（message.ts） |
| `update` | PUT | `/api/media/interaction/message/{message_ulid}` | `putMessage`（message.ts） |
| `delete` | DELETE | `/api/media/interaction/message/{message_ulid}` | `deleteMessage`（message.ts） |
| `save_reaction` | POST | `/api/media/interaction/message/{message_ulid}/reaction` | `postMessageReaction`（message.ts） |
| `create_poll_vote` | POST | `/api/media/interaction/message/{message_ulid}/poll/vote` | `postMessagePollVote`（message.ts） |
| `update_poll_close` | PUT | `/api/media/interaction/message/{message_ulid}/poll/close` | `putMessagePollClose`（message.ts） |
| `list_link` | GET | `/api/media/interaction/message/link` | `getMessageLinks`（message.ts） |
| `create_ai_reply` | POST | `/api/media/interaction/message/ai` | `postMessageAi`（message.ts） |

## AdvertiseAPI

`adapter/inbound/advertise/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/advertise` | `postAdvertise`（advertise.ts） |
| `list_me` | GET | `/api/advertise/me` | `getAdvertisesMe`（advertise.ts） |
| `list_personal` | GET | `/api/advertise/personal/{user_ulid}` | `getPersonalAdvertises`（advertise.ts） |
| `list_global` | GET | `/api/advertise/global` | `getGlobalAdvertises`（advertise.ts） |
| `get` | GET | `/api/advertise/{ulid}` | `getAdvertise`（advertise.ts） |
| `update` | PUT | `/api/advertise/{ulid}` | `putAdvertise`（advertise.ts） |
| `delete` | DELETE | `/api/advertise` | `deleteAdvertises`（advertise.ts） |
| `create_view` | POST | `/api/advertise/{ulid}/view` | `postAdvertiseView`（advertise.ts） |

## PaymentAPI

`adapter/inbound/payment/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `list_plan` | GET | `/api/payment/plan` | `getPaymentPlans`（payment.ts） |
| `create_subscription_checkout` | POST | `/api/payment/subscription/checkout` | `postPaymentSubscriptionCheckout`（payment.ts） |
| `get_subscription` | GET | `/api/payment/subscription` | `getPaymentSubscription`（payment.ts） |
| `update_subscription` | PUT | `/api/payment/subscription` | `putPaymentSubscription`（payment.ts） |
| `create_subscription_cancel` | POST | `/api/payment/subscription/cancel` | `postPaymentSubscriptionCancel`（payment.ts） |
| `delete_subscription_cancel` | DELETE | `/api/payment/subscription/cancel` | `deletePaymentSubscriptionCancel`（payment.ts） |
| `create_method` | POST | `/api/payment/method` | `postPaymentMethod`（payment.ts） |
| `create_product_checkout` | POST | `/api/payment/product/checkout` | `postPaymentProductCheckout`（payment.ts） |
| `get_membership` | GET | `/api/payment/membership` | `getPaymentMembership`（payment.ts） |
| `create_membership_checkout` | POST | `/api/payment/membership/checkout` | `postPaymentMembershipCheckout`（payment.ts） |
| `save_membership` | POST | `/api/payment/membership` | `postPaymentMembership`（payment.ts） |
| `create_membership_cancel` | POST | `/api/payment/membership/cancel` | `postPaymentMembershipCancel`（payment.ts） |
| `delete_membership` | DELETE | `/api/payment/membership` | `deletePaymentMembership`（payment.ts） |
| `get_advertise_price` | GET | `/api/payment/advertise/price` | `getPaymentAdPrice`（payment.ts） |
| `create_advertise_checkout` | POST | `/api/payment/advertise/checkout` | `postPaymentAdCheckout`（payment.ts） |
| `create_advertise_cancel` | POST | `/api/payment/advertise/cancel` | `postPaymentAdCancel`（payment.ts） |
| `get_seller` | GET | `/api/payment/seller` | `getPaymentSeller`（payment.ts） |
| `create_seller_onboard` | POST | `/api/payment/seller/onboard` | `postPaymentSellerOnboard`（payment.ts） |
| `list_seller_sale` | GET | `/api/payment/seller/sale` | `getPaymentSellerSales`（payment.ts） |
| `create_webhook` | POST | `/api/payment/webhook` | なし（Stripe から呼ばれる） |

## AnalyticsAPI

`adapter/inbound/analytics/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get` | GET | `/api/analytics` | `getAnalytics`（analytics.ts） |
| `get_compare` | GET | `/api/analytics/compare` | `getAnalyticsCompare`（analytics.ts） |
| `get_media` | GET | `/api/analytics/{media_type}/{ulid}` | `getAnalyticsMedia`（analytics.ts） |
| `create_watch` | POST | `/api/analytics/watch` | `postAnalyticsWatch`（analytics.ts） |
| `create_impression` | POST | `/api/analytics/impression` | `postAnalyticsImpression`（analytics.ts） |

## FE だけの型

- 郵便番号の検索は外の API で、FE の `getAddress`（external/address.ts）が呼ぶ

| 型 | ファイル | 項目 |
|---|---|---|
| `AddressResult` | `api/schema/address.ts` | zipcode・prefcode・address1・address2・address3・kana1・kana2・kana3 |
| `Address` | `api/schema/address.ts` | status・message・results |
| `MediaCreateIn` | `api/schema/media/common.ts` | channelUlid・categoryUlid・title・content・isLimited・isPublished・publishedAt |
| `MediaUpdateIn` | `api/schema/media/common.ts` | categoryUlid・title・content・isLimited・isPublished・publishedAt |
