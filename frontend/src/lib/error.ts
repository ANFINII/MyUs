import axios, { AxiosResponse } from 'axios'
import { ok, err } from 'neverthrow'
import { Result } from 'neverthrow'
import { ErrorOut } from 'types/internal/common'
import { ErrorType, FetchError } from 'utils/constants/enum'

export interface ApiError {
  status: number
  type?: ErrorType
  message?: string
}

export type ApiOut<T> = Result<T, ApiError>

export const isApiError = (value: unknown): value is ApiError => {
  return typeof value === 'object' && value !== null && 'status' in value && typeof value.status === 'number'
}

const errorType = (value: unknown): ErrorType | undefined => {
  return Object.values(ErrorType).find((type) => type === value)
}

export const errorMessage = (error: ApiError, fallback: FetchError): string => {
  return error.message?.startsWith('error.') ? error.message : fallback
}

export const apiOut = async <T>(apiCall: Promise<AxiosResponse<T>>): Promise<ApiOut<T>> => {
  try {
    const res = await apiCall
    return ok(res.data)
  } catch (e) {
    if (axios.isAxiosError<ErrorOut>(e)) {
      const data = e.response?.data
      return err({ status: e.response?.status ?? 500, type: errorType(data?.type), message: data?.message })
    }
    return err({ status: 500, message: FetchError.Error })
  }
}
