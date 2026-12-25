import { AiProvider, AudioBarColor, BarColor, NotificationSound, PlayerColor } from 'utils/constants/enum'

export interface UserOut {
  ulid: string
  avatar: string
  nickname: string
  barColor: BarColor
  audioBarColor: AudioBarColor
  playerColor: PlayerColor
  aiProvider?: AiProvider
  sound: NotificationSound
  isSearchTagShown: boolean
  isActive: boolean
  isStaff: boolean
  isAiConnected: boolean
  aiProviders: AiProvider[]
}

export interface AuthorOut {
  ulid: string
  avatar: string
  nickname: string
  followerCount: number
}

export interface MediaUserOut {
  isLike: boolean
  isSubscribe: boolean
  isMember: boolean
}

export interface SearchTagIn {
  name: string
  sequence: number
}

export interface SearchTagOut {
  name: string
  sequence: number
}
