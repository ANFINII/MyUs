import { BarColor, MediaType, PlayerColor } from 'utils/constants/enum'

export interface UserOut {
  ulid: string
  avatar: string
  nickname: string
  barColor: BarColor
  playerColor: PlayerColor
  isActive: boolean
  isStaff: boolean
  isVideoAdOff: boolean
  isAiConnected: boolean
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

export interface LikeOut {
  likeCount: number
  isLike: boolean
}

export interface LikeMediaIn {
  ulid: string
  mediaType: MediaType
}

export interface LikeCommentIn {
  ulid: string
}
