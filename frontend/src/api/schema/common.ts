import { ErrorType, MediaSort } from 'utils/constants/enum'

export interface SearchIn {
  channel?: string
  search?: string
  sort?: MediaSort
  limit?: number
  offset?: number
}

export interface MeSearchIn extends SearchIn {
  category?: string
  isLimited?: boolean
  isPublished?: boolean
}

export interface BulkDeleteIn {
  ulids: string[]
}

export interface ErrorOut {
  type: ErrorType
  message: string
}

export interface SuccessOut {
  message: string
}
