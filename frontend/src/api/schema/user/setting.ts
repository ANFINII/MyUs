import { AiProvider, AudioBarColor, BarColor, NotificationSound, Country, GenderType, PlayerColor } from 'utils/constants/enum'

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
  audioBarColor: AudioBarColor
  playerColor: PlayerColor
  aiProvider?: AiProvider
  isAdShown: boolean
  isSearchTagShown: boolean
  isHistorySaved: boolean
}

export interface UserCustomAiIn {
  provider: AiProvider
  apiKey: string
}

export interface UserCustomAiDeleteIn {
  provider: AiProvider
}

export interface UserCustomAiOut {
  provider: AiProvider
  keySuffix: string
}

export interface UserCustomOut {
  plan: string
  barColor: BarColor
  audioBarColor: AudioBarColor
  playerColor: PlayerColor
  aiProvider?: AiProvider
  isAdShown: boolean
  isSearchTagShown: boolean
  isHistorySaved: boolean
  ais: UserCustomAiOut[]
}

export interface UserNotificationIn {
  sound: NotificationSound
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
