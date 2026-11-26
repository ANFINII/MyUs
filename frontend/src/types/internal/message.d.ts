import { Author } from 'types/internal/user'

export interface Message {
  ulid: string
  replyCount: number
  text: string
  author: Author
  createdAt: Date
  updatedAt: Date
}

export interface MessageReply extends Message {
  parentUlid: string
}

export interface MessageCreateIn {
  chatUlid: string
  text: string
  parentUlid: string
}

export interface MessageUpdateIn {
  text: string
}
