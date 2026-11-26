import { Author } from 'types/internal/user'

export interface Message {
  ulid: string
  replyCount: number
  text: string
  createdAt: Date
  updatedAt: Date
  author: Author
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
