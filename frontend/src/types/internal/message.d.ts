import { Author } from 'types/internal/user'

export interface Message {
  ulid: string
  text: string
  replyCount: number
  created: Date
  updated: Date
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
