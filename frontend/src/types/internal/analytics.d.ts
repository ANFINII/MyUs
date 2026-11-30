import { AnalyticsMetric, AnalyticsPeriod, Currency, MediaType } from 'utils/constants/enum'

export interface AnalyticsParams {
  period: AnalyticsPeriod
  mediaType?: MediaType
}

export interface AnalyticsSeries {
  metric: AnalyticsMetric
  previousTotal: number
  counts: number[]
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
  series: AnalyticsSeries[]
  works: AnalyticsWork[]
  earning?: AnalyticsEarning
}
