export interface FilterItem {
  key: string
  label: string
  value: string
  options: Option[]
  disabled?: boolean
}

export interface Option {
  label: string
  value: string
  disabled?: boolean
}
