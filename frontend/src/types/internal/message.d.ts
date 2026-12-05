import { MessageOut } from 'api/schema/media/interaction/message'

export interface MessageReply extends MessageOut {
  parentUlid: string
}

export interface MentionUser {
  ulid: string
  nickname: string
  avatar: string
  isOwner: boolean
}
