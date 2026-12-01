import { MediaSort } from 'utils/constants/enum'

export interface Search {
  name?: string
  count: number
}

export interface SearchParams {
  search?: string
  limit?: number
  offset?: number
  channel?: string
  sort?: MediaSort
}
