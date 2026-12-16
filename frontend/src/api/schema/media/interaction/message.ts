import { AuthorOut } from 'api/schema/user'
import { AiProvider, ReactionEmoji } from 'utils/constants/enum'

export interface MessagePollCreateIn {
  voteLimit: number
  endsAt?: Date
  options: string[]
}

export interface MessageCreateIn {
  chatUlid: string
  parentUlid: string
  text: string
  poll?: MessagePollCreateIn
}

export interface MessageAiIn {
  chatUlid: string
  question: string
  messageUlids: string[]
  provider?: AiProvider
}

export interface MessageAiOut {
  provider: AiProvider
  model: string
  text: string
}

export interface MessageUpdateIn {
  text: string
}

export interface MessageReactionIn {
  emoji: ReactionEmoji
}

export interface MessageReactionOut {
  emoji: ReactionEmoji
  reactionCount: number
  isReacted: boolean
}

export interface MessagePollVoteIn {
  optionUlids: string[]
}

export interface MessagePollOptionOut {
  ulid: string
  text: string
  voteCount: number
  isVoted: boolean
}

export interface MessagePollOut {
  voteLimit: number
  voterCount: number
  isClosed: boolean
  endsAt?: Date
  options: MessagePollOptionOut[]
}

export interface MessageOut {
  ulid: string
  text: string
  replyCount: number
  createdAt: Date
  updatedAt: Date
  author: AuthorOut
  replyAuthors: AuthorOut[]
  reactions: MessageReactionOut[]
  poll?: MessagePollOut
}

export interface MessageLinkOut {
  ulid: string
  chatTitle: string
  text: string
  isJoinable: boolean
  createdAt: Date
  author: AuthorOut
}
