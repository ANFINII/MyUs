import { AiProvider, BarColor, Country, GenderType, PlayerColor } from 'utils/constants/enum'

export interface UserProfileIn {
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
  avatarFile?: File
}

export interface UserProfileOut {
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

export interface UserMypageIn {
  email: string
  bio: string
  bannerFile?: File
}

export interface UserMypageOut {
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

export interface UserCustomIn {
  barColor: BarColor
  playerColor: PlayerColor
  isAdShown: boolean
  isHistoryRecorded: boolean
}

export interface UserCustomAiIn {
  provider: AiProvider
  apiKey: string
}

export interface UserCustomOut {
  plan: string
  barColor: BarColor
  playerColor: PlayerColor
  isAdShown: boolean
  isHistoryRecorded: boolean
  aiProvider?: AiProvider
  aiKeySuffix: string
}

export interface UserNotificationIn {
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
  isRelation: boolean
}

export type UserNotificationOut = UserNotificationIn
