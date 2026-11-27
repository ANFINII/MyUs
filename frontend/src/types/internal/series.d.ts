import { Channel } from 'types/internal/channel'
import { MediaType } from 'utils/constants/enum'

export interface SeriesIn {
  channelUlid: string
  mediaType: MediaType
  title: string
}

export interface SeriesUpdateIn {
  title: string
  mediaUlids: string[]
}

export interface Series {
  ulid: string
  title: string
  mediaType: MediaType
  count: number
  mediaUlid: string
  image: string
  updatedAt: Date
}

export interface SeriesList {
  items: Series[]
}

export interface SeriesItem {
  ulid: string
  title: string
  image: string
  viewCount: number
  isPublished: boolean
  publishedAt: Date
}

export interface SeriesDetail {
  ulid: string
  title: string
  mediaType: MediaType
  channel: Channel
  items: SeriesItem[]
  candidates: SeriesItem[]
}

export interface SeriesCreateOut {
  ulid: string
}
