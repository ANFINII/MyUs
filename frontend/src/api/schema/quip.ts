import { AuthorOut } from 'api/schema/user'

export interface QuipCreateIn {
  channelUlid: string
  parentUlid: string
  text: string
  images?: File[]
}

export interface QuipUpdateIn {
  text: string
}

export interface QuipNoteIn {
  text: string
}

export interface QuipListIn {
  author?: string
  parent?: string
  hashtag?: string
  search?: string
  limit?: number
  offset?: number
}

export interface QuipTimelineIn {
  limit?: number
  offset?: number
}

export interface QuipImageOut {
  thumbnail: string
  image: string
  width: number
  height: number
}

export interface QuipNoteOut {
  ulid: string
  text: string
  createdAt: Date
}

export interface QuipChannelOut {
  ulid: string
  avatar: string
  name: string
}

export interface QuipOut {
  ulid: string
  parentUlid?: string
  text: string
  likeCount: number
  repostCount: number
  replyCount: number
  isLike: boolean
  isRepost: boolean
  isBookmark: boolean
  repostedAt?: Date
  editedAt?: Date
  pinnedAt?: Date
  createdAt: Date
  updatedAt: Date
  author: AuthorOut
  images: QuipImageOut[]
  notes: QuipNoteOut[]
  channel?: QuipChannelOut
  reposter?: AuthorOut
}

export interface QuipHashtagTrendOut {
  name: string
  count: number
}

export interface QuipRepostOut {
  repostCount: number
  isRepost: boolean
}

export interface QuipPinOut {
  isPinned: boolean
}

export interface QuipBookmarkOut {
  isBookmark: boolean
}
