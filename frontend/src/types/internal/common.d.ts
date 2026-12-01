import { ErrorType } from 'utils/constants/enum'

export interface ErrorOut {
  type: ErrorType
  message: string
}

export interface SuccessOut {
  message: string
}

export interface Option {
  label: string
  value: string
}
