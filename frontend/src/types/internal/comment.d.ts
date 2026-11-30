import { Author } from 'types/internal/user'
import { CommentType } from 'utils/constants/enum'

export interface Comment {
  ulid: string
  likeCount: number
  text: string
  isCommentLike: boolean
  createdAt: Date
  updatedAt: Date
  author: Author
  replys: Reply[]
}

export interface Reply {
  ulid: string
  likeCount: number
  text: string
  isCommentLike: boolean
  createdAt: Date
  updatedAt: Date
  author: Author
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
