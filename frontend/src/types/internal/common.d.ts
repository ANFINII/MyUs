export interface FilterItem {
  key: string
  label: string
  value: string
  options: Option[]
}

export interface Option {
  label: string
  value: string
  disabled?: boolean
}
