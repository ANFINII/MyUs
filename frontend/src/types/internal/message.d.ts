import { AuthorOut } from 'types/internal/user'
import { AiProvider, ReactionEmoji } from 'utils/constants/enum'

export interface MessageReactionOut {
  emoji: ReactionEmoji
  reactionCount: number
  isReacted: boolean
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
  replyCount: number
  text: string
  createdAt: Date
  updatedAt: Date
  author: AuthorOut
  replyAuthors: AuthorOut[]
  reactions: MessageReactionOut[]
  poll?: MessagePollOut
}

export interface MessageReply extends MessageOut {
  parentUlid: string
}

export interface MessageLinkOut {
  ulid: string
  chatTitle: string
  text: string
  isJoinable: boolean
  createdAt: Date
  author: AuthorOut
}

export interface MentionUser {
  ulid: string
  nickname: string
  avatar: string
  isOwner: boolean
}

export interface MessagePollCreateIn {
  voteLimit: number
  endsAt?: Date
  options: string[]
}

export interface MessageCreateIn {
  chatUlid: string
  text: string
  parentUlid: string
  poll?: MessagePollCreateIn
}

export interface MessageUpdateIn {
  text: string
}

export interface MessageReactionIn {
  emoji: ReactionEmoji
}

export interface MessagePollVoteIn {
  optionUlids: string[]
}

export interface MessageAiIn {
  chatUlid: string
  question: string
}

export interface MessageAiOut {
  provider: AiProvider
  model: string
  text: string
}
