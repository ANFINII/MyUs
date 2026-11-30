import { AuthorOut } from 'types/internal/user'
import { CommentType } from 'utils/constants/enum'

export interface CommentOut {
  ulid: string
  likeCount: number
  text: string
  isCommentLike: boolean
  createdAt: Date
  updatedAt: Date
  author: AuthorOut
  replys: ReplyOut[]
}

export interface ReplyOut {
  ulid: string
  likeCount: number
  text: string
  isCommentLike: boolean
  createdAt: Date
  updatedAt: Date
  author: AuthorOut
}

export interface CommentCreateIn {
  text: string
  typeName: CommentType
  objectUlid: string
  parentUlid: string
}

export interface CommentUpdateIn {
  text: string
}
