import { ErrorType } from 'utils/constants/enum'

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
