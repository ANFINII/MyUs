import { MediaType } from 'utils/constants/enum'

export interface WatchHistoryIn {
  mediaType?: MediaType
  limit: number
  offset: number
}

export interface WatchHistoryDeleteIn {
  ids: number[]
}

export interface WatchHistoryOut {
  id: number
  mediaType: MediaType
  ulid: string
  title: string
  thumbnail: string
  channelName: string
  watchedAt: Date
}

export interface WatchHistoryListOut {
  total: number
  items: WatchHistoryOut[]
}
