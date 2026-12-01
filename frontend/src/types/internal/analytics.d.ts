import { AnalyticsMetric, AnalyticsPeriod, AnalyticsSource, Currency, MediaType } from 'utils/constants/enum'

export interface AnalyticsWatchIn {
  ulid: string
  mediaType: MediaType
  seconds: number
  positions: number[]
}

export interface AnalyticsParams {
  period: AnalyticsPeriod
  mediaType?: MediaType
}

export interface AnalyticsSeriesOut {
  metric: AnalyticsMetric
  previousTotal: number
  counts: number[]
}

export interface AnalyticsSourceCount {
  source: AnalyticsSource
  count: number
}

export interface AnalyticsEarningOut {
  currency: Currency
  previousTotal: number
  counts: number[]
}

export interface AnalyticsWorkOut {
  ulid: string
  mediaType: MediaType
  title: string
  image: string
  periodViewCount: number
  viewCount: number
}

export interface AnalyticsOut {
  countedFrom: Date
  countedTo: Date
  userpage: AnalyticsSeriesOut
  series: AnalyticsSeriesOut[]
  sources: AnalyticsSourceCount[]
  works: AnalyticsWorkOut[]
  earning?: AnalyticsEarningOut
}

export interface AnalyticsMediaOut {
  ulid: string
  mediaType: MediaType
  title: string
  image: string
  viewCount: number
  likeCount: number
  publishedAt: Date
  countedFrom: Date
  countedTo: Date
  series: AnalyticsSeriesOut[]
  sources: AnalyticsSourceCount[]
  retention: number[]
}

export interface AnalyticsCard {
  key: string
  label: string
  total: string
  note: string
  sub?: string
  isUp?: boolean
  values: number[]
  formatValue: (value: number) => string
}
