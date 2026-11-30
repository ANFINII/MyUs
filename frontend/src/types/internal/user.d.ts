import { AiProvider, BarColor, Country, GenderType, MediaType, NotificationObjectType, NotificationType, PlayerColor } from 'utils/constants/enum'

export interface UserOut {
  avatar: string
  ulid: string
  nickname: string
  barColor: BarColor
  playerColor: PlayerColor
  isActive: boolean
  isStaff: boolean
  isVideoAdOff: boolean
  isAiConnected: boolean
}

export interface AuthorOut {
  avatar: string
  ulid: string
  nickname: string
  followerCount: number
}

export interface NotificationUserOut {
  avatar: string
  ulid: string
  nickname: string
}

export interface SettingProfileOut {
  avatar: string
  email: string
  username: string
  nickname: string
  lastName: string
  firstName: string
  year: number
  month: number
  day: number
  gender: GenderType
  phone: string
  country: Country
  postalCode: string
  prefecture: string
  city: string
  street: string
}

export interface SettingProfileIn {
  avatarFile?: File
  email: string
  username: string
  nickname: string
  lastName: string
  firstName: string
  gender: GenderType
  year: number
  month: number
  day: number
  phone: string
  country: Country
  postalCode: string
  prefecture: string
  city: string
  street: string
}

export interface SettingMypageOut {
  ulid: string
  banner: string
  email: string
  bio: string
  followerCount: number
  followeeCount: number
  plan: string
  planStartedAt?: Date
  planEndsAt?: Date
}

export interface SettingMypageIn {
  bannerFile?: File
  email: string
  bio: string
}

export interface FollowUserOut {
  avatar: string
  ulid: string
  nickname: string
  bio: string
  followerCount: number
  followeeCount: number
}

export interface FollowIn {
  ulid: string
  isFollow: boolean
}

export interface FollowOut {
  isFollow: boolean
  followerCount: number
}

export interface LikeMediaIn {
  ulid: string
  mediaType: MediaType
}

export interface LikeCommentIn {
  ulid: string
}

export interface LikeOut {
  isLike: boolean
  likeCount: number
}

export interface SearchTagIn {
  name: string
  sequence: number
}

export interface SearchTagOut {
  name: string
  sequence: number
}

export interface NotificationContentOut {
  id: number
  ulid: string
  title: string
  text: string
  viewCount: number
  mediaType?: MediaType
  mediaUlid: string
  threadUlid: string
}

export interface NotificationItemOut {
  ulid: string
  sender: NotificationUserOut
  receiver: NotificationUserOut
  typeNo: number
  typeName: NotificationType
  objectType: NotificationObjectType
  contentObject: NotificationContentOut
  isConfirmed: boolean
}

export interface NotificationOut {
  count: number
  items: NotificationItemOut[]
}

export interface SettingCustomIn {
  barColor: BarColor
  playerColor: PlayerColor
  isAdShown: boolean
}

export interface SettingCustomOut {
  plan: string
  barColor: BarColor
  playerColor: PlayerColor
  isAdShown: boolean
  aiProvider?: AiProvider
  aiKeySuffix: string
}

export interface SettingCustomAiIn {
  provider: AiProvider
  apiKey: string
}

export interface SettingNotificationIn {
  isVideo: boolean
  isAudio: boolean
  isBlog: boolean
  isComic: boolean
  isPicture: boolean
  isChat: boolean
  isFollow: boolean
  isReply: boolean
  isMention: boolean
  isLike: boolean
  isViews: boolean
}

export type SettingNotificationOut = SettingNotificationIn
