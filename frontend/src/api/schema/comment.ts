import { AuthorOut } from 'api/schema/user'
import { CommentType } from 'utils/constants/enum'

export interface CommentCreateIn {
  parentUlid: string
  typeName: CommentType
  objectUlid: string
  text: string
}

export interface CommentUpdateIn {
  text: string
}

export interface CommentOut {
  ulid: string
  text: string
  likeCount: number
  isCommentLike: boolean
  createdAt: Date
  updatedAt: Date
  author: AuthorOut
  replys: ReplyOut[]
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
