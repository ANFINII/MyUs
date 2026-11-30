import { AnalyticsMetric, AnalyticsPeriod, AnalyticsSource, Currency, MediaType } from 'utils/constants/enum'

export interface AnalyticsParams {
  period: AnalyticsPeriod
  mediaType?: MediaType
}

export interface AnalyticsSeries {
  metric: AnalyticsMetric
  previousTotal: number
  counts: number[]
}

export interface AnalyticsSourceCount {
  source: AnalyticsSource
  count: number
}

export interface AnalyticsEarning {
  currency: Currency
  previousTotal: number
  counts: number[]
}

export interface AnalyticsWork {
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
  userpage: AnalyticsSeries
  series: AnalyticsSeries[]
  sources: AnalyticsSourceCount[]
  works: AnalyticsWork[]
  earning?: AnalyticsEarning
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
  series: AnalyticsSeries[]
  sources: AnalyticsSourceCount[]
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
