import { Author } from 'types/internal/user'
import { ReactionEmoji } from 'utils/constants/enum'

export interface MessageReaction {
  emoji: ReactionEmoji
  reactionCount: number
  isReacted: boolean
}

export interface Message {
  ulid: string
  replyCount: number
  text: string
  lastRepliedAt?: Date
  createdAt: Date
  updatedAt: Date
  author: Author
  replyAuthors: Author[]
  reactions: MessageReaction[]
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

export interface MessageReactionIn {
  emoji: ReactionEmoji
}
