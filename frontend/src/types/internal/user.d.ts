import { BarColor, MediaType, PlayerColor } from 'utils/constants/enum'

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

export interface MediaUserOut {
  isLike: boolean
  isSubscribe: boolean
  isMember: boolean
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
