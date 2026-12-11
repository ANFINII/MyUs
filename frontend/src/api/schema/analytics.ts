import { AiProvider, AnalyticsAiTarget, AnalyticsCompareMetric, AnalyticsMetric, AnalyticsPeriod, AnalyticsSource, Currency, MediaType } from 'utils/constants/enum'

export interface AnalyticsIn {
  period: AnalyticsPeriod
  mediaType?: MediaType
  countedFrom?: string
  countedTo?: string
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
  counts: number[]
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
  thumbnail: string
  periodViewCount: number
  viewCount: number
}

export interface AnalyticsSaleOut {
  mediaType: MediaType
  ulid: string
  title: string
  thumbnail: string
  saleCount: number
  amount: number
}

export interface AnalyticsCompareIn {
  metric: AnalyticsCompareMetric
}

export interface AnalyticsAiIn extends AnalyticsIn {
  provider?: AiProvider
}

export interface AnalyticsCompareAiIn extends AnalyticsCompareIn {
  provider?: AiProvider
}

export interface AnalyticsPostOut {
  mediaType: MediaType
  ulid: string
  title: string
  publishedAt: Date
}

export interface AnalyticsCompareWorkOut {
  mediaType: MediaType
  ulid: string
  title: string
  thumbnail: string
  publishedAt: Date
  counts: number[]
}

export interface AnalyticsCompareOut {
  works: AnalyticsCompareWorkOut[]
}

export interface AnalyticsViewerLayerOut {
  once: number
  occasional: number
  frequent: number
}

export interface AnalyticsOut {
  countedFrom: Date
  countedTo: Date
  userpage: AnalyticsSeriesOut
  series: AnalyticsSeriesOut[]
  viewerLayer: AnalyticsViewerLayerOut
  previousViewerLayer: AnalyticsViewerLayerOut
  viewerAge: number[]
  previousViewerAge: number[]
  viewHours: number[]
  sources: AnalyticsSourceOut[]
  works: AnalyticsWorkOut[]
  sales: AnalyticsSaleOut[]
  posts: AnalyticsPostOut[]
  earning?: AnalyticsEarningOut
}

export interface AnalyticsMediaOut {
  mediaType: MediaType
  ulid: string
  title: string
  thumbnail: string
  viewCount: number
  likeCount: number
  publishedAt: Date
  countedFrom: Date
  countedTo: Date
  series: AnalyticsSeriesOut[]
  sources: AnalyticsSourceOut[]
  retention: number[]
  averageRetention: number[]
}

export interface AnalyticsAiOut {
  provider: AiProvider
  model: string
  text: string
}

export interface AnalyticsAiHistoryIn {
  target: AnalyticsAiTarget
  mediaUlid: string
}

export interface AnalyticsAiHistoryCreateIn {
  target: AnalyticsAiTarget
  mediaUlid: string
  provider: AiProvider
  model: string
  text: string
}

export interface AnalyticsAiHistoryOut {
  ulid: string
  target: AnalyticsAiTarget
  mediaUlid: string
  provider: AiProvider
  model: string
  text: string
  createdAt: string
}
