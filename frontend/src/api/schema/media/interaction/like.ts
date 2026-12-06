import { MediaType } from 'utils/constants/enum'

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

export interface LikeQuipIn {
  ulid: string
}
