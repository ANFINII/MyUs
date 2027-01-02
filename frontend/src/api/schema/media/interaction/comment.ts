import { AuthorOut } from 'api/schema/user'
import { CommentType } from 'utils/constants/enum'

export interface CommentCreateIn {
  typeName: CommentType
  objectUlid: string
  parentUlid: string
  text: string
}

export interface CommentUpdateIn {
  text: string
}

export interface ReplyOut {
  ulid: string
  text: string
  likeCount: number
  isCommentLike: boolean
  createdAt: Date
  updatedAt: Date
  author: AuthorOut
}

export interface CommentOut {
  ulid: string
  text: string
  likeCount: number
  isCommentLike: boolean
  pinnedAt?: Date
  createdAt: Date
  updatedAt: Date
  author: AuthorOut
  replys: ReplyOut[]
}

export interface CommentPinOut {
  isPinned: boolean
}
