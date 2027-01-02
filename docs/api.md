# API の一覧

BE の router と FE の `api/internal` の関数の対応。

- API を押すと `docs/openapi.json` のスキーマが開く。router・schema を変えたら `python manage.py export_openapi` で書き出し直す
- 並びは [order.md](order.md)、メソッドの名前は [backend.md](backend.md)、FE の型は [frontend.md](frontend.md)
- FE が「なし」のメソッドは要らない。理由を書いたものは除く
- WebSocket `ws/notification`・`ws/chat/detail/<ulid>`・`ws/live/<ulid>` は載せない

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
| `send_email_change` | POST | `/api/auth/email/change/send` | `postEmailChangeSend`（auth.ts） |
| `update_email` | POST | `/api/auth/email/change` | `postEmailChange`（auth.ts） |
| `update_password` | POST | `/api/auth/password/change` | `postPasswordChange`（auth.ts） |
| `reset_password_email` | POST | `/api/auth/password/reset/email` | `postPasswordResetEmail`（auth.ts） |
| `reset_password_verify` | GET | `/api/auth/password/reset/verify` | `getPasswordResetVerify`（auth.ts） |
| `reset_password` | POST | `/api/auth/password/reset` | `postPasswordReset`（auth.ts） |
| `withdrawal` | POST | `/api/auth/withdrawal` | `postWithdrawal`（auth.ts） |

## UserAPI

`adapter/inbound/user/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get_me` | GET | `/api/user/me` | `getUserMe`（user/index.ts） |
| `list_search_tag` | GET | `/api/user/search_tag` | `getSearchTags`（user/index.ts） |
| `update_search_tag` | PUT | `/api/user/search_tag` | `putSearchTags`（user/index.ts） |
| `save_follow` | POST | `/api/user/follow` | `postFollow`（user/index.ts） |
| `list_follower` | GET | `/api/user/followers` | `getFollowers`（user/index.ts） |
| `list_followee` | GET | `/api/user/followees` | `getFollowees`（user/index.ts） |
| `list_notification` | GET | `/api/user/notification` | `getNotifications`（user/index.ts） |
| `update_notification` | PUT | `/api/user/notification` | `putNotification`（user/index.ts） |
| `delete_notification` | DELETE | `/api/user/notification` | `deleteNotification`（user/index.ts） |

## SettingProfileAPI

`adapter/inbound/setting/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get` | GET | `/api/setting/profile` | `getSettingProfile`（user/setting.ts） |
| `update` | PUT | `/api/setting/profile` | `putSettingProfile`（user/setting.ts） |

## SettingMypageAPI

`adapter/inbound/setting/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get` | GET | `/api/setting/mypage` | `getSettingMypage`（user/setting.ts） |
| `update` | PUT | `/api/setting/mypage` | `putSettingMypage`（user/setting.ts） |

## SettingCustomAPI

`adapter/inbound/setting/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get` | GET | `/api/setting/custom` | `getSettingCustom`（user/setting.ts） |
| `update` | PUT | `/api/setting/custom` | `putSettingCustom`（user/setting.ts） |
| `update_ai` | PUT | `/api/setting/custom/ai` | `putSettingCustomAi`（user/setting.ts） |
| `delete_ai` | DELETE | `/api/setting/custom/ai` | `deleteSettingCustomAi`（user/setting.ts） |

## SettingNotificationAPI

`adapter/inbound/setting/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get` | GET | `/api/setting/notification` | `getSettingNotification`（user/setting.ts） |
| `update` | PUT | `/api/setting/notification` | `putSettingNotification`（user/setting.ts） |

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
| `get` | GET | `/api/userpage/{ulid}` | `getUserpage`（user/index.ts） |
| `list_media` | GET | `/api/userpage/{ulid}/media` | `getUserpageMedia`（user/index.ts） |
| `list_advertise` | GET | `/api/userpage/{ulid}/advertise` | `getUserpageAdvertises`（user/index.ts） |
| `create_view` | POST | `/api/userpage/{ulid}/view` | `postUserpageView`（user/index.ts） |

## HomeAPI

`adapter/inbound/media/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get` | GET | `/api/media/home` | `getHome`（media/list.ts） |

## RankingAPI

`adapter/inbound/media/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `list` | GET | `/api/media/ranking` | `getRanking` |

## MediaLinkAPI

`adapter/inbound/media/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get_link` | GET | `/api/media/link` | `getMediaLink`（media/common.ts） |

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
| `list_hires` | GET | `/api/media/audio/hires` | `getHiresList`（media/common.ts） |
| `get` | GET | `/api/media/audio/{ulid}` | `getAudio`（media/detail.ts） |
| `update` | PUT | `/api/media/audio/{ulid}` | `putAudio`（media/update.ts） |
| `delete` | DELETE | `/api/media/audio` | `deleteAudios`（media/delete.ts） |
| `get_hires` | GET | `/api/media/audio/{ulid}/hires` | `getHires`（media/common.ts） |
| `get_hires_download_url` | GET | `/api/media/audio/{ulid}/hires/download` | `getHiresDownloadUrl`（media/common.ts） |

## BlogAPI

`adapter/inbound/media/main/blog/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/media/blog` | `postBlog`（media/create.ts） |
| `create_ai_proofread` | POST | `/api/media/blog/ai/proofread` | `postBlogAiProofread`（media/ai.ts） |
| `create_ai_format` | POST | `/api/media/blog/ai/format` | `postBlogAiFormat`（media/ai.ts） |
| `create_ai_design` | POST | `/api/media/blog/ai/design` | `postBlogAiDesign`（media/ai.ts） |
| `create_ai_title` | POST | `/api/media/blog/ai/title` | `postBlogAiTitle`（media/ai.ts） |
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
| `get_download_url` | GET | `/api/media/picture/{ulid}/download` | `getPictureDownloadUrl`（media/common.ts） |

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

## LiveAPI

`adapter/inbound/live/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/live` | `postLive`（live.ts） |
| `get_me` | GET | `/api/live/{ulid}/me` | `getLiveMe`（live.ts） |
| `get` | GET | `/api/live/{ulid}` | `getLive`（live.ts） |
| `create_key` | POST | `/api/live/{ulid}/key` | `postLiveKey`（live.ts） |
| `get_config` | GET | `/api/live/config` | `getLiveConfig`（live.ts） |

## CategoryAPI

`adapter/inbound/media/metadata/category/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `list` | GET | `/api/media/metadata/category` | `getCategories`（media/metadata/category.ts） |

## HashtagAPI

`adapter/inbound/media/metadata/hashtag/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `list` | GET | `/api/media/metadata/hashtag` | `getHashtags`（media/metadata/hashtag.ts） |
| `update` | PUT | `/api/media/metadata/hashtag` | `putHashtags`（media/metadata/hashtag.ts） |

## RelationAPI

`adapter/inbound/media/metadata/relation/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get` | GET | `/api/media/metadata/relation/{media_type}/{ulid}` | `getRelation`（media/metadata/relation.ts） |
| `update` | PUT | `/api/media/metadata/relation/{media_type}/{ulid}` | `putRelation`（media/metadata/relation.ts） |
| `list_child` | GET | `/api/media/metadata/relation/{media_type}/{ulid}/children` | `getRelationChildren`（media/metadata/relation.ts） |
| `delete_child` | DELETE | `/api/media/metadata/relation/{media_type}/{ulid}/children/{child_type}/{child_ulid}` | `deleteRelationChild`（media/metadata/relation.ts） |

## SeriesAPI

`adapter/inbound/media/collection/series/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/media/collection/series` | `postSeries`（media/collection/series.ts） |
| `list_me` | GET | `/api/media/collection/series/me` | `getSeriesListMe`（media/collection/series.ts） |
| `get_me` | GET | `/api/media/collection/series/me/{ulid}` | `getSeriesMe`（media/collection/series.ts） |
| `list` | GET | `/api/media/collection/series` | `getSeriesList`（media/collection/series.ts） |
| `get` | GET | `/api/media/collection/series/{ulid}` | `getSeries`（media/collection/series.ts） |
| `update` | PUT | `/api/media/collection/series/{ulid}` | `putSeries`（media/collection/series.ts） |
| `delete` | DELETE | `/api/media/collection/series/{ulid}` | `deleteSeries`（media/collection/series.ts） |

## PlaylistAPI

`adapter/inbound/media/collection/playlist/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/media/collection/playlist` | `postPlaylist`（media/collection/playlist.ts） |
| `list_me` | GET | `/api/media/collection/playlist/me` | `getPlaylistsMe`（media/collection/playlist.ts） |
| `list` | GET | `/api/media/collection/playlist` | `getPlaylists`（media/collection/playlist.ts） |
| `get` | GET | `/api/media/collection/playlist/{ulid}` | `getPlaylist`（media/collection/playlist.ts） |
| `update` | PUT | `/api/media/collection/playlist/{ulid}` | `putPlaylist`（media/collection/playlist.ts） |
| `delete` | DELETE | `/api/media/collection/playlist/{ulid}` | `deletePlaylist`（media/collection/playlist.ts） |
| `create_audio` | POST | `/api/media/collection/playlist/{ulid}/audio` | `postPlaylistAudio`（media/collection/playlist.ts） |
| `delete_audio` | DELETE | `/api/media/collection/playlist/{ulid}/audio/{audio_ulid}` | `deletePlaylistAudio`（media/collection/playlist.ts） |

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
| `save_media` | POST | `/api/media/interaction/like/media` | `postLikeMedia`（media/interaction/like.ts） |
| `save_comment` | POST | `/api/media/interaction/like/comment` | `postLikeComment`（media/interaction/like.ts） |
| `save_quip` | POST | `/api/media/interaction/like/quip` | `postLikeQuip`（media/interaction/like.ts） |

## CommentAPI

`adapter/inbound/media/interaction/comment/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/media/interaction/comment` | `postComment`（media/interaction/comment.ts） |
| `update` | PUT | `/api/media/interaction/comment/{comment_ulid}` | `putComment`（media/interaction/comment.ts） |
| `delete` | DELETE | `/api/media/interaction/comment/{comment_ulid}` | `deleteComment`（media/interaction/comment.ts） |
| `save_pin` | POST | `/api/media/interaction/comment/{comment_ulid}/pin` | `postCommentPin`（media/interaction/comment.ts） |

## MessageAPI

`adapter/inbound/media/interaction/message/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/media/interaction/message` | `postMessage`（media/interaction/message.ts） |
| `list_reply` | GET | `/api/media/interaction/message/{message_ulid}` | `getMessageReplies`（media/interaction/message.ts） |
| `update` | PUT | `/api/media/interaction/message/{message_ulid}` | `putMessage`（media/interaction/message.ts） |
| `delete` | DELETE | `/api/media/interaction/message/{message_ulid}` | `deleteMessage`（media/interaction/message.ts） |
| `save_reaction` | POST | `/api/media/interaction/message/{message_ulid}/reaction` | `postMessageReaction`（media/interaction/message.ts） |
| `create_poll_vote` | POST | `/api/media/interaction/message/{message_ulid}/poll/vote` | `postMessagePollVote`（media/interaction/message.ts） |
| `update_poll_close` | PUT | `/api/media/interaction/message/{message_ulid}/poll/close` | `putMessagePollClose`（media/interaction/message.ts） |
| `list_link` | GET | `/api/media/interaction/message/link` | `getMessageLinks`（media/interaction/message.ts） |
| `create_ai_reply` | POST | `/api/media/interaction/message/ai` | `postMessageAi`（media/interaction/message.ts） |

## QuipAPI

`adapter/inbound/quip/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/quip` | `postQuip`（quip.ts） |
| `list_timeline` | GET | `/api/quip/timeline` | `getQuipTimeline`（quip.ts） |
| `list_trend` | GET | `/api/quip/trend` | `getQuipTrend`（quip.ts） |
| `list_hashtag_trend` | GET | `/api/quip/hashtag/trend` | `getQuipHashtagTrend`（quip.ts） |
| `list_bookmark` | GET | `/api/quip/bookmark` | `getQuipBookmarks`（quip.ts） |
| `list` | GET | `/api/quip` | `getQuips`（quip.ts） |
| `get` | GET | `/api/quip/{quip_ulid}` | `getQuip`（quip.ts） |
| `update` | PUT | `/api/quip/{quip_ulid}` | `putQuip`（quip.ts） |
| `delete` | DELETE | `/api/quip/{quip_ulid}` | `deleteQuip`（quip.ts） |
| `create_note` | POST | `/api/quip/{quip_ulid}/note` | `postQuipNote`（quip.ts） |
| `update_note` | PUT | `/api/quip/{quip_ulid}/note/{note_ulid}` | `putQuipNote`（quip.ts） |
| `delete_note` | DELETE | `/api/quip/{quip_ulid}/note/{note_ulid}` | `deleteQuipNote`（quip.ts） |
| `save_repost` | POST | `/api/quip/{quip_ulid}/repost` | `postQuipRepost`（quip.ts） |
| `save_bookmark` | POST | `/api/quip/{quip_ulid}/bookmark` | `postQuipBookmark`（quip.ts） |
| `save_pin` | POST | `/api/quip/{quip_ulid}/pin` | `postQuipPin`（quip.ts） |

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
| `create_log` | POST | `/api/advertise/{ulid}/log` | `postAdvertiseLog`（advertise.ts） |
| `get_report` | GET | `/api/advertise/{ulid}/report` | `getAdvertiseReport`（advertise.ts） |
| `cancel` | POST | `/api/advertise/{ulid}/cancel` | `postAdvertiseCancel`（advertise.ts） |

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
| `list_advertise_share` | GET | `/api/payment/advertise/share` | `getPaymentAdShares`（payment.ts） |
| `list_advertise_share_work` | GET | `/api/payment/advertise/share/work` | `getPaymentAdShareWorks`（payment.ts） |
| `get_advertise_share_channel` | GET | `/api/payment/advertise/share/channel` | `getPaymentAdShareChannel`（payment.ts） |
| `create_advertise_share_channel` | POST | `/api/payment/advertise/share/channel` | `postPaymentAdShareChannel`（payment.ts） |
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
| `list_ai_history` | GET | `/api/analytics/ai/history` | `getAnalyticsAiHistory`（analytics.ts） |
| `create_ai_history` | POST | `/api/analytics/ai/history` | `postAnalyticsAiHistory`（analytics.ts） |
| `delete_ai_history` | DELETE | `/api/analytics/ai/history/{ulid}` | `deleteAnalyticsAiHistory`（analytics.ts） |
| `get_media` | GET | `/api/analytics/{media_type}/{ulid}` | `getAnalyticsMedia`（analytics.ts） |
| `create_watch` | POST | `/api/analytics/watch` | `postAnalyticsWatch`（analytics.ts） |
| `create_impression` | POST | `/api/analytics/impression` | `postAnalyticsImpression`（analytics.ts） |
| `create_ai` | POST | `/api/analytics/ai` | `postAnalyticsAi`（analytics.ts） |
| `create_media_ai` | POST | `/api/analytics/{media_type}/{ulid}/ai` | `postAnalyticsMediaAi`（analytics.ts） |
| `create_compare_ai` | POST | `/api/analytics/compare/ai` | `postAnalyticsCompareAi`（analytics.ts） |

## FE だけの型

- 郵便番号の検索は外の API で、FE の `getAddress`（external/address.ts）が呼ぶ

| 型 | ファイル | 項目 |
|---|---|---|
| `AddressResult` | `api/schema/address.ts` | zipcode・prefcode・address1・address2・address3・kana1・kana2・kana3 |
| `Address` | `api/schema/address.ts` | status・message・results |
