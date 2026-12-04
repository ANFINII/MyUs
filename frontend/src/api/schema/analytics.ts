import { AnalyticsMetric, AnalyticsPeriod, AnalyticsSource, Currency, MediaType } from 'utils/constants/enum'

export interface AnalyticsIn {
  period: AnalyticsPeriod
  mediaType?: MediaType
}

export interface AnalyticsWatchIn {
  ulid: string
  mediaType: MediaType
  seconds: number
  positions: number[]
}

export interface AnalyticsImpressionItemIn {
  ulid: string
  mediaType: MediaType
}

export interface AnalyticsImpressionIn {
  source: AnalyticsSource
  items: AnalyticsImpressionItemIn[]
}

export interface AnalyticsSeriesOut {
  metric: AnalyticsMetric
  previousCounts: number[]
  counts: number[]
}

export interface AnalyticsSourceOut {
  source: AnalyticsSource
  count: number
}

export interface AnalyticsEarningOut {
  currency: Currency
  previousCounts: number[]
  counts: number[]
}

export interface AnalyticsWorkOut {
  mediaType: MediaType
  ulid: string
  title: string
  image: string
  periodViewCount: number
  viewCount: number
}

export interface AnalyticsCompareWorkOut {
  mediaType: MediaType
  ulid: string
  title: string
  image: string
  publishedAt: Date
  counts: number[]
}

export interface AnalyticsCompareOut {
  works: AnalyticsCompareWorkOut[]
}

export interface AnalyticsOut {
  countedFrom: Date
  countedTo: Date
  userpage: AnalyticsSeriesOut
  series: AnalyticsSeriesOut[]
  sources: AnalyticsSourceOut[]
  works: AnalyticsWorkOut[]
  earning?: AnalyticsEarningOut
}

export interface AnalyticsMediaOut {
  mediaType: MediaType
  ulid: string
  title: string
  image: string
  viewCount: number
  likeCount: number
  publishedAt: Date
  countedFrom: Date
  countedTo: Date
  series: AnalyticsSeriesOut[]
  sources: AnalyticsSourceOut[]
  retention: number[]
}
