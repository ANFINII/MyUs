import { ChannelOut } from 'api/schema/channel'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { HashtagOut } from 'api/schema/media/metadata/hashtag'
import { MediaUserOut } from 'api/schema/user'
import { AnalyticsSource, MediaType } from 'utils/constants/enum'

export interface MediaCreateIn {
  channelUlid: string
  categoryUlid: string
  title: string
  content: string
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
}

export interface MediaUpdateIn {
  categoryUlid: string
  title: string
  content: string
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
}

export interface MediaCreateOut {
  ulid: string
}

export interface MediaOut {
  ulid: string
  title: string
  content: string
  viewCount: number
  likeCount: number
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  createdAt: Date
  updatedAt: Date
  channel: ChannelOut
  category: CategoryOut
}

export interface MediaDetailOut {
  ulid: string
  title: string
  content: string
  viewCount: number
  likeCount: number
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  createdAt: Date
  updatedAt: Date
  channel: ChannelOut
  mediaUser: MediaUserOut
  hashtags: HashtagOut[]
}

export interface MediaSeriesOut<T> {
  ulid: string
  title: string
  items: T[]
}

export interface MediaViewIn {
  ulid: string
  mediaType: MediaType
  source: AnalyticsSource
}

export interface MediaViewOut {
  viewCount: number
}

export interface MediaLinkOut {
  mediaType: MediaType
  ulid: string
  title: string
  thumbnail: string
  channelName: string
}
