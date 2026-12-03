# API の一覧

[目次](index.html)

BE の `adapter/inbound` の router と schema と、FE の `api/internal` の関数と `api/schema` の型の対応。

- 並びの決まりは [order.md](order.md)、router のメソッドの名前は [backend.md](backend.md) の「router のメソッド」、FE の型の置き場と並びは [frontend.md](frontend.md) の「型の名前」にある
- 項目は FE の名前で書く。BE は snake_case にした名前
- 作品の FE の入力は、共通の `MediaCreateIn`・`MediaUpdateIn` を継ぐ。そのため項目の並びは BE と違い、共通の項目 → 作品ごとの項目の順になる。この例外は [frontend.md](frontend.md) の「型の名前」に書いてある
- FE の関数が「なし」のメソッドと、FE が「なし」の型は、FE の `api/internal` から呼ばないので要らない。「なし」の後ろに理由を書いたものは除く
- チャットの WebSocket `ws/chat/detail/<ulid>` は router ではないので載せない。consumer は `adapter/inbound/websocket/consumer.py`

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

`adapter/inbound/auth/schema.py` と `api/schema/auth.ts`

| 型 | FE | 項目 |
|---|---|---|
| `LoginIn` | あり | username・password |
| `SignupEmailIn` | あり | email・locale |
| `SignupIn` | あり | token・email・username・nickname・lastName・firstName・password1・password2・year・month・day・gender・country |
| `SignupVerifyOut` | あり | email |
| `PasswordChangeIn` | あり | oldPassword・password1・password2 |
| `PasswordResetEmailIn` | あり | email・locale |
| `PasswordResetIn` | あり | token・password1・password2 |
| `PasswordResetVerifyOut` | あり | email |
| `WithdrawalIn` | あり | password |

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
| `save_like_media` | POST | `/api/user/like/media` | `postLikeMedia`（user.ts） |
| `save_like_comment` | POST | `/api/user/like/comment` | `postLikeComment`（user.ts） |
| `list_notification` | GET | `/api/user/notification` | `getNotifications`（user.ts） |
| `update_notification` | PUT | `/api/user/notification` | `putNotification`（user.ts） |
| `delete_notification` | DELETE | `/api/user/notification` | `deleteNotification`（user.ts） |

`adapter/inbound/user/schema.py` と `api/schema/user.ts`。`Follow*` は `api/schema/follow.ts`、`Notification*` は `api/schema/notification.ts`

| 型 | FE | 項目 |
|---|---|---|
| `UserOut` | あり | ulid・avatar・nickname・barColor・playerColor・isActive・isStaff・isVideoAdOff・isAiConnected |
| `AuthorOut` | あり | ulid・avatar・nickname・followerCount |
| `MediaUserOut` | あり | isLike・isSubscribe・isMember |
| `SearchTagIn` | あり | name・sequence |
| `SearchTagOut` | あり | name・sequence |
| `LikeOut` | あり | likeCount・isLike |
| `LikeMediaIn` | あり | ulid・mediaType |
| `LikeCommentIn` | あり | ulid |
| `FollowIn` | あり | ulid・isFollow |
| `FollowUserOut` | あり | ulid・avatar・nickname・bio・followerCount・followeeCount |
| `FollowOut` | あり | followerCount・isFollow |
| `NotificationIn` | あり | ulid |
| `NotificationUserOut` | あり | ulid・avatar・nickname |
| `NotificationContentOut` | あり | id・ulid・mediaType・mediaUlid・threadUlid・title・childTitle・text・viewCount |
| `NotificationItemOut` | あり | ulid・objectType・typeNo・typeName・isConfirmed・sender・receiver・contentObject |
| `NotificationOut` | あり | count・items |

## UserpageAPI

`adapter/inbound/userpage/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get` | GET | `/api/user/userpage/{ulid}` | `getUserpage`（user.ts） |
| `create_view` | POST | `/api/user/userpage/{ulid}/view` | `postUserpageView`（user.ts） |
| `list_media` | GET | `/api/user/userpage/{ulid}/media` | `getUserpageMedia`（user.ts） |
| `list_advertise` | GET | `/api/user/userpage/{ulid}/advertise` | `getUserpageAdvertises`（user.ts） |

`adapter/inbound/userpage/schema.py` と `api/schema/userpage.ts`

| 型 | FE | 項目 |
|---|---|---|
| `UserpageOut` | あり | avatar・banner・email・nickname・bio・followerCount・followeeCount・isFollow・joinedAt・subscribeChannelUlids・channels |
| `UserpageMediaOut` | あり | videos・audios・blogs・comics・pictures・chats |

## ChannelAPI

`adapter/inbound/channel/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/channel` | `postChannel`（channel.ts） |
| `list` | GET | `/api/channel` | `getChannels`（channel.ts） |
| `update` | PUT | `/api/channel/{ulid}` | `putChannel`（channel.ts） |
| `save_subscribe` | POST | `/api/channel/subscribe` | `postChannelSubscribe`（channel.ts） |
| `list_subscribe` | GET | `/api/channel/subscribe` | `getChannelSubscribe`（channel.ts） |

`adapter/inbound/channel/schema.py` と `api/schema/channel.ts`。`SubscribeIn`・`SubscribeOut` は `api/schema/subscribe.ts`。一覧は `ChannelsOut = list[ChannelOut]`

| 型 | FE | 項目 |
|---|---|---|
| `ChannelIn` | あり | name・description・avatarFile |
| `ChannelOwnerOut` | あり | ulid・nickname・avatar |
| `ChannelOut` | あり | ulid・avatar・name・description・subscriberCount・isDefault・owner |
| `ChannelCreateOut` | あり | ulid |
| `SubscribeIn` | あり | channelUlid・isSubscribe |
| `SubscribeOut` | あり | subscriberCount・isSubscribe |

## PaymentAPI

`adapter/inbound/payment/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get_subscription` | GET | `/api/payment/subscription` | `getPaymentSubscription`（payment.ts） |
| `list_plan` | GET | `/api/payment/plan` | `getPaymentPlans`（payment.ts） |
| `create_subscription_checkout` | POST | `/api/payment/subscription/checkout` | `postPaymentSubscriptionCheckout`（payment.ts） |
| `update_subscription` | PUT | `/api/payment/subscription` | `putPaymentSubscription`（payment.ts） |
| `create_method` | POST | `/api/payment/method` | `postPaymentMethod`（payment.ts） |
| `create_subscription_cancel` | POST | `/api/payment/subscription/cancel` | `postPaymentSubscriptionCancel`（payment.ts） |
| `delete_subscription_cancel` | DELETE | `/api/payment/subscription/cancel` | `deletePaymentSubscriptionCancel`（payment.ts） |
| `create_product_checkout` | POST | `/api/payment/product/checkout` | `postPaymentProductCheckout`（payment.ts） |
| `get_membership` | GET | `/api/payment/membership` | `getPaymentMembership`（payment.ts） |
| `save_membership` | POST | `/api/payment/membership` | `postPaymentMembership`（payment.ts） |
| `delete_membership` | DELETE | `/api/payment/membership` | `deletePaymentMembership`（payment.ts） |
| `create_membership_checkout` | POST | `/api/payment/membership/checkout` | `postPaymentMembershipCheckout`（payment.ts） |
| `create_membership_cancel` | POST | `/api/payment/membership/cancel` | `postPaymentMembershipCancel`（payment.ts） |
| `get_advertise_price` | GET | `/api/payment/advertise/price` | `getPaymentAdPrice`（payment.ts） |
| `create_advertise_checkout` | POST | `/api/payment/advertise/checkout` | `postPaymentAdCheckout`（payment.ts） |
| `create_advertise_cancel` | POST | `/api/payment/advertise/cancel` | `postPaymentAdCancel`（payment.ts） |
| `get_seller` | GET | `/api/payment/seller` | `getPaymentSeller`（payment.ts） |
| `create_seller_onboard` | POST | `/api/payment/seller/onboard` | `postPaymentSellerOnboard`（payment.ts） |
| `list_seller_sale` | GET | `/api/payment/seller/sale` | `getPaymentSellerSales`（payment.ts） |
| `create_webhook` | POST | `/api/payment/webhook` | なし（Stripe から呼ばれる） |

`adapter/inbound/payment/schema.py` と `api/schema/payment.ts`

| 型 | FE | 項目 |
|---|---|---|
| `MoneyOut` | あり | amount・currency |
| `ProductOut` | あり | ulid・status・price |
| `PaymentSubscriptionCheckoutIn` | あり | plan・locale |
| `PaymentSubscriptionIn` | あり | plan |
| `PaymentMethodIn` | あり | locale |
| `PaymentSubscriptionOut` | あり | isCanceled・isPastDue・periodEndsAt |
| `PaymentPlanOut` | あり | name・price |
| `PaymentCheckoutOut` | あり | url |
| `PaymentCancelOut` | あり | canceledAt・periodEndsAt |
| `PaymentMethodOut` | あり | url |
| `PaymentProductCheckoutIn` | あり | productUlid・locale |
| `PaymentMembershipIn` | あり | channelUlid・price |
| `PaymentMembershipChannelIn` | あり | channelUlid |
| `PaymentMembershipCheckoutIn` | あり | channelUlid・locale |
| `PaymentMembershipOut` | あり | price・isClosed・isMember・isCanceled・periodEndsAt |
| `PaymentAdvertiseCheckoutIn` | あり | advertiseUlid・locale |
| `PaymentAdvertiseCancelIn` | あり | advertiseUlid |
| `PaymentAdvertiseCancelOut` | あり | refund |
| `PaymentSellerOnboardIn` | あり | locale |
| `PaymentSellerOut` | あり | currency・isAvailable・isRegistered・isEnabled |
| `PaymentSaleOut` | あり | entryType・paymentType・currency・amount・fee・earning・occurredAt |
| `PaymentSellerOnboardOut` | あり | url |
| `PaymentWebhookOut` | なし（Stripe だけが受ける） | message |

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

`adapter/inbound/advertise/schema.py` と `api/schema/advertise.ts`

| 型 | FE | 項目 |
|---|---|---|
| `AdvertiseCreateIn` | あり | title・url・content・type・weeks・isPublished・endsOn・regions・image・video |
| `AdvertiseUpdateIn` | あり | title・url・content・isPublished・endsOn・regions・image・video |
| `AdvertiseCreateOut` | あり | ulid |
| `AdvertiseOut` | あり | ulid・title・url・content・image・video・type・format・status・price・weeks・impression・viewCount・isPublished・endsOn・createdAt・updatedAt・regions・author |
| `AdvertiseListOut` | あり | total・isAdvertise・items |
| `AdvertiseViewOut` | あり | viewCount |
| `AdvertisePriceIn` | あり | weeks・format・regions |
| `AdvertisePriceOut` | あり | rate・weekly・price |

## AnalyticsAPI

`adapter/inbound/analytics/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get` | GET | `/api/analytics` | `getAnalytics`（analytics.ts） |
| `get_media` | GET | `/api/analytics/{media_type}/{ulid}` | `getAnalyticsMedia`（analytics.ts） |
| `create_watch` | POST | `/api/analytics/watch` | `postAnalyticsWatch`（analytics.ts） |

`adapter/inbound/analytics/schema.py` と `api/schema/analytics.ts`

| 型 | FE | 項目 |
|---|---|---|
| `AnalyticsIn` | あり | period・mediaType |
| `AnalyticsWatchIn` | あり | ulid・mediaType・seconds・positions |
| `AnalyticsSeriesOut` | あり | metric・previousTotal・counts |
| `AnalyticsSourceOut` | あり | source・count |
| `AnalyticsEarningOut` | あり | currency・previousTotal・counts |
| `AnalyticsWorkOut` | あり | mediaType・ulid・title・image・periodViewCount・viewCount |
| `AnalyticsOut` | あり | countedFrom・countedTo・userpage・series・sources・works・earning |
| `AnalyticsMediaOut` | あり | mediaType・ulid・title・image・viewCount・likeCount・publishedAt・countedFrom・countedTo・series・sources・retention |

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

`adapter/inbound/setting/schema.py` と `api/schema/setting.ts`

| 型 | FE | 項目 |
|---|---|---|
| `UserProfileIn` | あり | email・username・nickname・lastName・firstName・year・month・day・gender・phone・country・postalCode・prefecture・city・street・avatarFile |
| `UserProfileOut` | あり | avatar・email・username・nickname・lastName・firstName・year・month・day・gender・phone・country・postalCode・prefecture・city・street |
| `UserMypageIn` | あり | email・bio・bannerFile |
| `UserMypageOut` | あり | ulid・banner・email・bio・followerCount・followeeCount・plan・planStartedAt・planEndsAt |
| `UserCustomIn` | あり | barColor・playerColor・isAdShown |
| `UserCustomAiIn` | あり | provider・apiKey |
| `UserCustomOut` | あり | plan・barColor・playerColor・isAdShown・aiProvider・aiKeySuffix |
| `UserNotificationIn` | あり | isVideo・isAudio・isBlog・isComic・isPicture・isChat・isFollow・isReply・isMention・isLike・isViews・isRelation |
| `UserNotificationOut` | あり | isVideo・isAudio・isBlog・isComic・isPicture・isChat・isFollow・isReply・isMention・isLike・isViews・isRelation |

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

`adapter/inbound/media/schema.py` と `api/schema/media.ts`

| 型 | FE | 項目 |
|---|---|---|
| `MediaViewIn` | あり | ulid・mediaType・source |
| `MediaViewOut` | あり | viewCount |
| `HomeOut` | あり | videos・audios・blogs・comics・pictures・chats |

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

`adapter/inbound/media/main/video/schema.py` と `api/schema/media.ts`

| 型 | FE | 項目 |
|---|---|---|
| `VideoCreateIn` | あり | channelUlid・categoryUlid・title・content・isLimited・isPublished・publishedAt・videoUpload・isAdShown・image |
| `VideoUploadCreateIn` | あり | channelUlid・filename・contentType・size |
| `VideoUploadPartIn` | あり | token・partNumbers |
| `VideoUpdateIn` | あり | categoryUlid・title・content・isLimited・isPublished・publishedAt・videoUpload・isAdShown・image |
| `VideoUploadOut` | あり | token・partSize・partCount |
| `VideoUploadPartOut` | あり | urls |
| `VideoOut` | あり | ulid・title・content・viewCount・likeCount・isLimited・isPublished・publishedAt・createdAt・updatedAt・channel・category・image・video・convert・encodeStatus・isAdShown |
| `VideoListOut` | あり | total・items |
| `VideoDetailOut` | あり | ulid・title・content・viewCount・likeCount・isLimited・isPublished・publishedAt・createdAt・updatedAt・channel・mediaUser・hashtags・image・video・convert・isAdShown・comments |
| `VideoDetailsOut` | あり | detail・list・series |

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

`adapter/inbound/media/main/audio/schema.py` と `api/schema/media.ts`

| 型 | FE | 項目 |
|---|---|---|
| `AudioCreateIn` | あり | channelUlid・categoryUlid・title・content・isLimited・isPublished・publishedAt・lyric・image・audio |
| `AudioUpdateIn` | あり | categoryUlid・title・content・isLimited・isPublished・publishedAt・lyric・image・audio |
| `HiresIn` | あり | price・saleStatus・hires |
| `HiresUrlOut` | あり | url |
| `HiresOut` | あり | sampleRate・bitDepth |
| `AudioOut` | あり | ulid・title・content・viewCount・likeCount・isLimited・isPublished・publishedAt・createdAt・updatedAt・channel・category・lyric・image・audio・gain・encodeStatus・hires・product |
| `AudioListOut` | あり | total・items |
| `AudioDetailOut` | あり | ulid・title・content・viewCount・likeCount・isLimited・isPublished・publishedAt・createdAt・updatedAt・channel・mediaUser・hashtags・lyric・image・audio・gain・isPurchased・comments・hires・product |
| `AudioDetailsOut` | あり | detail・list・series |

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

`adapter/inbound/media/main/blog/schema.py` と `api/schema/media.ts`

| 型 | FE | 項目 |
|---|---|---|
| `BlogCreateIn` | あり | channelUlid・categoryUlid・title・content・isLimited・isPublished・publishedAt・richtext・paidText・price・isPromotion・image |
| `BlogUpdateIn` | あり | categoryUlid・title・content・isLimited・isPublished・publishedAt・richtext・paidText・price・saleStatus・isPromotion・image |
| `BlogOut` | あり | ulid・title・content・viewCount・likeCount・isLimited・isPublished・publishedAt・createdAt・updatedAt・channel・category・richtext・paidText・image・isPromotion・product |
| `BlogListOut` | あり | total・items |
| `BlogDetailOut` | あり | ulid・title・content・viewCount・likeCount・isLimited・isPublished・publishedAt・createdAt・updatedAt・channel・mediaUser・hashtags・richtext・paidText・image・isPromotion・isPurchased・comments・product |
| `BlogDetailsOut` | あり | detail・list・series |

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

`adapter/inbound/media/main/comic/schema.py` と `api/schema/media.ts`

| 型 | FE | 項目 |
|---|---|---|
| `ComicCreateIn` | あり | channelUlid・categoryUlid・title・content・isLimited・isPublished・publishedAt・image・pages |
| `ComicUpdateIn` | あり | categoryUlid・title・content・isLimited・isPublished・publishedAt・price・saleStatus・freePages・pages・image・newPages |
| `ComicPageOut` | あり | path・url |
| `ComicOut` | あり | ulid・title・content・viewCount・likeCount・isLimited・isPublished・publishedAt・createdAt・updatedAt・channel・category・image・freePages・pages・product |
| `ComicListOut` | あり | total・items |
| `ComicDetailOut` | あり | ulid・title・content・viewCount・likeCount・isLimited・isPublished・publishedAt・createdAt・updatedAt・channel・mediaUser・hashtags・image・pageCount・isPurchased・pages・comments・product |
| `ComicDetailsOut` | あり | detail・list・series |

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

`adapter/inbound/media/main/picture/schema.py` と `api/schema/media.ts`

| 型 | FE | 項目 |
|---|---|---|
| `PictureCreateIn` | あり | channelUlid・categoryUlid・title・content・isLimited・isPublished・publishedAt・images |
| `PictureUpdateIn` | あり | categoryUlid・title・content・isLimited・isPublished・publishedAt・price・saleStatus・isCommercial・images・newImages |
| `PictureUrlOut` | あり | urls |
| `PictureImageOut` | あり | path・url・format・width・height |
| `PictureOut` | あり | ulid・title・content・viewCount・likeCount・isLimited・isPublished・publishedAt・createdAt・updatedAt・channel・category・image・isCommercial・images・product |
| `PictureListOut` | あり | total・items |
| `PictureDetailOut` | あり | ulid・title・content・viewCount・likeCount・isLimited・isPublished・publishedAt・createdAt・updatedAt・channel・mediaUser・hashtags・image・isCommercial・isPurchased・images・comments・product |
| `PictureDetailsOut` | あり | detail・list・series |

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

`adapter/inbound/media/main/chat/schema.py` と `api/schema/media.ts`

| 型 | FE | 項目 |
|---|---|---|
| `ChatCreateIn` | あり | channelUlid・categoryUlid・title・content・isLimited・isPublished・publishedAt・endsOn |
| `ChatUpdateIn` | あり | categoryUlid・title・content・isLimited・isPublished・publishedAt・price・saleStatus・endsOn・saleEndsOn |
| `ChatOut` | あり | ulid・title・content・viewCount・likeCount・isLimited・isPublished・publishedAt・createdAt・updatedAt・channel・category・threadCount・joinedCount・endsOn・saleEndsOn・product |
| `ChatListOut` | あり | total・items |
| `ChatDetailOut` | あり | ulid・title・content・viewCount・likeCount・isLimited・isPublished・publishedAt・createdAt・updatedAt・channel・mediaUser・hashtags・threadCount・joinedCount・isPurchased・endsOn・saleEndsOn・expiresAt・messages・product |
| `ChatDetailsOut` | あり | detail・list・series |

## CategoryAPI

`adapter/inbound/media/metadata/category/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `list` | GET | `/api/media/metadata/category` | `getCategories`（category.ts） |

`adapter/inbound/media/metadata/category/schema.py` と `api/schema/category.ts`

| 型 | FE | 項目 |
|---|---|---|
| `CategoryOut` | あり | ulid・jpName・enName |

## HashtagAPI

`adapter/inbound/media/metadata/hashtag/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `list` | GET | `/api/media/metadata/hashtag` | `getHashtags`（hashtag.ts） |
| `update` | PUT | `/api/media/metadata/hashtag` | `putHashtags`（hashtag.ts） |

`adapter/inbound/media/metadata/hashtag/schema.py` と `api/schema/hashtag.ts`。一覧は `HashtagsOut = list[HashtagOut]`

| 型 | FE | 項目 |
|---|---|---|
| `HashtagIn` | あり | ulid・name |
| `HashtagOut` | あり | ulid・name |
| `MediaHashtagsIn` | あり | mediaType・mediaUlid・hashtags |

## RelationAPI

`adapter/inbound/media/metadata/relation/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `get` | GET | `/api/media/metadata/relation/{media_type}/{ulid}` | `getRelation`（relation.ts） |
| `update` | PUT | `/api/media/metadata/relation/{media_type}/{ulid}` | `putRelation`（relation.ts） |
| `list_child` | GET | `/api/media/metadata/relation/{media_type}/{ulid}/children` | `getRelationChildren`（relation.ts） |
| `delete_child` | DELETE | `/api/media/metadata/relation/{media_type}/{ulid}/children/{child_type}/{child_ulid}` | `deleteRelationChild`（relation.ts） |

`adapter/inbound/media/metadata/relation/schema.py` と `api/schema/relation.ts`

| 型 | FE | 項目 |
|---|---|---|
| `RelationParentIn` | あり | mediaType・ulid |
| `RelationIn` | あり | parents |
| `RelationItemOut` | あり | mediaType・ulid・title |
| `RelationOut` | あり | count・parents |
| `RelationChildrenOut` | あり | isOwner・parent・children |

## CommentAPI

`adapter/inbound/media/interaction/comment/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/media/interaction/comment` | `postComment`（comment.ts） |
| `update` | PUT | `/api/media/interaction/comment/{comment_ulid}` | `putComment`（comment.ts） |
| `delete` | DELETE | `/api/media/interaction/comment/{comment_ulid}` | `deleteComment`（comment.ts） |

`adapter/inbound/media/interaction/comment/schema.py` と `api/schema/comment.ts`

| 型 | FE | 項目 |
|---|---|---|
| `CommentCreateIn` | あり | typeName・objectUlid・parentUlid・text |
| `CommentUpdateIn` | あり | text |
| `ReplyOut` | あり | ulid・text・likeCount・isCommentLike・createdAt・updatedAt・author |
| `CommentOut` | あり | ulid・text・likeCount・isCommentLike・createdAt・updatedAt・author・replys |

## MessageAPI

`adapter/inbound/media/interaction/message/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/media/interaction/message` | `postMessage`（message.ts） |
| `update` | PUT | `/api/media/interaction/message/{message_ulid}` | `putMessage`（message.ts） |
| `delete` | DELETE | `/api/media/interaction/message/{message_ulid}` | `deleteMessage`（message.ts） |
| `list_reply` | GET | `/api/media/interaction/message/{message_ulid}` | `getMessageReplies`（message.ts） |
| `save_reaction` | POST | `/api/media/interaction/message/{message_ulid}/reaction` | `postMessageReaction`（message.ts） |
| `create_poll_vote` | POST | `/api/media/interaction/message/{message_ulid}/poll/vote` | `postMessagePollVote`（message.ts） |
| `update_poll_close` | PUT | `/api/media/interaction/message/{message_ulid}/poll/close` | `putMessagePollClose`（message.ts） |
| `list_link` | GET | `/api/media/interaction/message/link` | `getMessageLinks`（message.ts） |
| `create_ai_reply` | POST | `/api/media/interaction/message/ai` | `postMessageAi`（message.ts） |

`adapter/inbound/media/interaction/message/schema.py` と `api/schema/message.ts`

| 型 | FE | 項目 |
|---|---|---|
| `MessagePollCreateIn` | あり | voteLimit・endsAt・options |
| `MessageCreateIn` | あり | chatUlid・parentUlid・text・poll |
| `MessageAiIn` | あり | chatUlid・question |
| `MessageAiOut` | あり | provider・model・text |
| `MessageUpdateIn` | あり | text |
| `MessageReactionIn` | あり | emoji |
| `MessageReactionOut` | あり | emoji・reactionCount・isReacted |
| `MessagePollVoteIn` | あり | optionUlids |
| `MessagePollOptionOut` | あり | ulid・text・voteCount・isVoted |
| `MessagePollOut` | あり | voteLimit・voterCount・isClosed・endsAt・options |
| `MessageOut` | あり | ulid・text・replyCount・createdAt・updatedAt・author・replyAuthors・reactions・poll |
| `MessageLinkOut` | あり | ulid・chatTitle・text・isJoinable・createdAt・author |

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

`adapter/inbound/media/collection/series/schema.py` と `api/schema/series.ts`

| 型 | FE | 項目 |
|---|---|---|
| `SeriesCreateIn` | あり | channelUlid・mediaType・title |
| `SeriesUpdateIn` | あり | title・mediaUlids |
| `SeriesOut` | あり | ulid・mediaType・title・count・image・updatedAt |
| `SeriesListOut` | あり | items |
| `SeriesItemOut` | あり | ulid・title・image・viewCount・isPublished・publishedAt |
| `SeriesDetailOut` | あり | ulid・mediaType・title・channel・items・candidates |
| `SeriesCreateOut` | あり | ulid |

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

`adapter/inbound/media/collection/playlist/schema.py` と `api/schema/playlist.ts`

| 型 | FE | 項目 |
|---|---|---|
| `PlaylistCreateIn` | あり | audioUlid・title・isPublished |
| `PlaylistUpdateIn` | あり | thumbnailUlid・title・description・isPublished・audioUlids |
| `PlaylistAudioIn` | あり | audioUlid |
| `PlaylistOut` | あり | ulid・title・description・image・count・isPublished・updatedAt・audioUlids |
| `PlaylistListOut` | あり | items |
| `PlaylistDetailOut` | あり | ulid・thumbnailUlid・title・description・image・isPublished・isOwner・updatedAt・author・audios |
| `PlaylistCreateOut` | あり | ulid |

## WatchLaterAPI

`adapter/inbound/media/collection/watch_later/router.py`

| メソッド | HTTP | URL | FE の関数 |
|---|---|---|---|
| `create` | POST | `/api/media/collection/watch-later` | `postWatchLater`（media/common.ts） |
| `list` | GET | `/api/media/collection/watch-later` | `getWatchLater`（media/common.ts） |

`adapter/inbound/media/collection/watch_later/schema.py` と `api/schema/watchLater.ts`

| 型 | FE | 項目 |
|---|---|---|
| `WatchLaterIn` | あり | videoUlid・isWatchLater |
| `WatchLaterOut` | あり | isWatchLater |

## ほかの型

`adapter/inbound/media/main/schema.py` と `api/schema/media.ts`

| 型 | FE | 項目 |
|---|---|---|
| `MediaCreateOut` | あり | ulid |
| `MediaOut` | あり | ulid・title・content・viewCount・likeCount・isLimited・isPublished・publishedAt・createdAt・updatedAt・channel・category |
| `MediaDetailOut` | あり | ulid・title・content・viewCount・likeCount・isLimited・isPublished・publishedAt・createdAt・updatedAt・channel・mediaUser・hashtags |
| `MediaSeriesOut` | あり | ulid・title・items |

`adapter/inbound/common/schema.py` と `api/schema/common.ts`

| 型 | FE | 項目 |
|---|---|---|
| `SearchIn` | あり | channel・search・sort・limit・offset |
| `BulkDeleteIn` | あり | ulids |
| `ErrorOut` | あり | type・message |
| `SuccessOut` | あり | message |

## FE だけの型

- 郵便番号の検索は外の API で、FE の `getAddress`（external/address.ts）が呼ぶ

| 型 | ファイル | 項目 |
|---|---|---|
| `AddressResult` | `api/schema/address.ts` | zipcode・prefcode・address1・address2・address3・kana1・kana2・kana3 |
| `Address` | `api/schema/address.ts` | status・message・results |
| `MediaCreateIn` | `api/schema/media.ts` | channelUlid・categoryUlid・title・content・isLimited・isPublished・publishedAt |
| `MediaUpdateIn` | `api/schema/media.ts` | categoryUlid・title・content・isLimited・isPublished・publishedAt |
