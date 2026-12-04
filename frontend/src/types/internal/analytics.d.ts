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
