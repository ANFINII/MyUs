import { Author } from 'types/internal/user'
import { CommentType } from 'utils/constants/enum'

export interface Comment {
  ulid: string
  likeCount: number
  text: string
  isCommentLike: boolean
  author: Author
  replys: Reply[]
  createdAt: Date
  updatedAt: Date
}

export interface Reply {
  ulid: string
  likeCount: number
  text: string
  isCommentLike: boolean
  author: Author
  createdAt: Date
  updatedAt: Date
}

export interface CommnetIn {
  text: string
  typeName: CommentType
  objectUlid: string
  parentUlid: string
}

export interface CommentUpdateIn {
  text: string
}
