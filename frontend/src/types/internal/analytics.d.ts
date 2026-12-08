export interface AnalyticsCard {
  key: string
  label: string
  total: string
  note: string
  sub?: string
  isUp?: boolean
  values: number[]
  previousValues: number[]
  formatValue: (value: number) => string
}

export interface AnalyticsTocItem<T extends string> {
  key: T
  label: string
  color: 'main' | 'reach' | 'watch' | 'reaction' | 'viewer'
}
