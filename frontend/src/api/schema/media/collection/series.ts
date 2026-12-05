import { ChannelOut } from 'api/schema/channel/channel'
import { MediaType } from 'utils/constants/enum'

export interface SeriesCreateIn {
  channelUlid: string
  mediaType: MediaType
  title: string
}

export interface SeriesUpdateIn {
  title: string
  mediaUlids: string[]
}

export interface SeriesOut {
  ulid: string
  mediaType: MediaType
  title: string
  count: number
  image: string
  updatedAt: Date
}

export interface SeriesListOut {
  items: SeriesOut[]
}

export interface SeriesItemOut {
  ulid: string
  title: string
  image: string
  viewCount: number
  isPublished: boolean
  publishedAt: Date
}

export interface SeriesDetailOut {
  ulid: string
  mediaType: MediaType
  title: string
  channel: ChannelOut
  items: SeriesItemOut[]
  candidates: SeriesItemOut[]
}

export interface SeriesCreateOut {
  ulid: string
}
