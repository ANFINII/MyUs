import { AuthorOut } from 'api/schema/user'

export interface QuipCreateIn {
  channelUlid: string
  parentUlid: string
  text: string
  images?: File[]
}

export interface QuipListIn {
  author?: string
  parent?: string
  limit?: number
  offset?: number
}

export interface QuipTimelineIn {
  limit?: number
  offset?: number
}

export interface QuipImageOut {
  image: string
  width: number
  height: number
}

export interface QuipChannelOut {
  ulid: string
  avatar: string
  name: string
}

export interface QuipOut {
  ulid: string
  text: string
  likeCount: number
  isLike: boolean
  createdAt: Date
  updatedAt: Date
  author: AuthorOut
  images: QuipImageOut[]
  channel?: QuipChannelOut
}
