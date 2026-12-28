import { ErrorType, MediaColumn, MediaSort } from 'utils/constants/enum'

export interface SearchIn {
  channel?: string
  category?: string
  search?: string
  sort?: MediaSort
  column?: MediaColumn
  limit?: number
  offset?: number
  isAsc?: boolean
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
