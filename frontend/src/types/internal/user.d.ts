import { BarColor, Country, GenderType, MediaType, NotificationObjectType, NotificationType, PlayerColor } from 'utils/constants/enum'

export interface UserMe {
  avatar: string
  ulid: string
  nickname: string
  barColor: BarColor
  playerColor: PlayerColor
  isActive: boolean
  isStaff: boolean
  isVideoAdvertiseOff: boolean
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
  introduction: string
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
  introduction: string
}

export interface MypageOut {
  banner: string
  ulid: string
  nickname: string
  email: string
  followerCount: number
  followingCount: number
  measurementId: string
  plan: string
  planStartDate?: string
  planEndDate?: string
  content: string
}

export interface MypageIn {
  bannerFile?: File
  email: string
  measurementId: string
  content: string
}

export interface Follow {
  avatar: string
  ulid: string
  nickname: string
  introduction: string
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
  sequence: number
  name: string
}

export interface SearchTagOut {
  sequence: number
  name: string
}

export interface ContentObject {
  id: number
  ulid: string
  title: string
  text: string
  read: number
  mediaType?: MediaType
  mediaUlid: string
  threadUlid: string
}

export interface Notification {
  ulid: string
  userFrom: NotificationUser
  userTo: NotificationUser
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
  isAdvertise: boolean
  barColor: BarColor
  playerColor: PlayerColor
}

export type UserCustomIn = UserCustom

export interface UserCustomOut {
  plan: string
  isAdvertise: boolean
  barColor: BarColor
  playerColor: PlayerColor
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
  isLike: boolean
  isViews: boolean
}

export type UserNotificationIn = UserNotification
export type UserNotificationOut = UserNotification
