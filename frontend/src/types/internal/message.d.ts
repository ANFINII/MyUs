import { Author } from 'types/internal/user'
import { AiProvider, ReactionEmoji } from 'utils/constants/enum'

export interface MessageReaction {
  emoji: ReactionEmoji
  reactionCount: number
  isReacted: boolean
}

export interface MessagePollOption {
  ulid: string
  text: string
  voteCount: number
  isVoted: boolean
}

export interface MessagePoll {
  voteLimit: number
  voterCount: number
  isClosed: boolean
  endsAt?: Date
  options: MessagePollOption[]
}

export interface Message {
  ulid: string
  replyCount: number
  text: string
  isAi: boolean
  createdAt: Date
  updatedAt: Date
  author: Author
  replyAuthors: Author[]
  reactions: MessageReaction[]
  poll?: MessagePoll
}

export interface MessageReply extends Message {
  parentUlid: string
}

export interface MessageLink {
  ulid: string
  chatTitle: string
  text: string
  isJoinable: boolean
  createdAt: Date
  author: Author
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
  isAi: boolean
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
