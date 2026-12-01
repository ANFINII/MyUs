import { AnalyticsPeriod, MediaType } from 'utils/constants/enum'

export interface AnalyticsParams {
  period: AnalyticsPeriod
  mediaType?: MediaType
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
