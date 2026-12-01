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
