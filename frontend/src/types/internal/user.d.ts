import { AiProvider, BarColor, Country, GenderType, MediaType, NotificationObjectType, NotificationType, PlayerColor } from 'utils/constants/enum'

export interface UserMe {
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

export interface Author {
  avatar: string
  ulid: string
  nickname: string
  followerCount: number
}

export interface NotificationUser {
  avatar: string
  ulid: string
  nickname: string
}

export interface ProfileOut {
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

export interface ProfileIn {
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

export interface MypageOut {
  ulid: string
  banner: string
  email: string
  bio: string
  measurementId: string
  followerCount: number
  followingCount: number
  plan: string
  planStartedAt?: Date
  planEndsAt?: Date
}

export interface MypageIn {
  bannerFile?: File
  email: string
  bio: string
  measurementId: string
}

export interface FollowUser {
  avatar: string
  ulid: string
  nickname: string
  bio: string
  followerCount: number
  followingCount: number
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

export interface ContentObject {
  id: number
  ulid: string
  title: string
  text: string
  viewCount: number
  mediaType?: MediaType
  mediaUlid: string
  threadUlid: string
}

export interface Notification {
  ulid: string
  sender: NotificationUser
  receiver: NotificationUser
  typeNo: number
  typeName: NotificationType
  objectType: NotificationObjectType
  contentObject: ContentObject
  isConfirmed: boolean
}

export interface NotificationOut {
  count: number
  items: Notification[]
}

export interface UserCustom {
  barColor: BarColor
  playerColor: PlayerColor
  isAdShown: boolean
}

export type UserCustomIn = UserCustom

export interface UserCustomOut {
  plan: string
  barColor: BarColor
  playerColor: PlayerColor
  isAdShown: boolean
  aiProvider?: AiProvider
  aiKeySuffix: string
}

export interface UserCustomAiIn {
  provider: AiProvider
  apiKey: string
}

export interface UserNotification {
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

export type UserNotificationIn = UserNotification
export type UserNotificationOut = UserNotification
