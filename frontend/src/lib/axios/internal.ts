import axios, { AxiosInstance } from 'axios'
import { API_URL } from 'lib/config'
import { axiosInterceptor } from '.'

type ContentType = 'json' | 'form'

const JSON_TIMEOUT_MS = 10000 // 10秒
const FILE_UPLOAD_TIMEOUT_MS = 60000 // 1分
export const LARGE_UPLOAD_TIMEOUT_MS = 1800000 // 30分
export const AI_TIMEOUT_MS = 90000
export const ZIP_TIMEOUT_MS = 120000

const axiosInstance = (baseURL: string, contentType: ContentType, timeout: number) => {
  const client = axios.create({
    baseURL,
    withCredentials: true,
    headers: {
      'Content-Type': contentType === 'json' ? 'application/json' : 'multipart/form-data',
    },
    timeout,
    paramsSerializer: { indexes: null },
    formSerializer: { indexes: null },
  })

  axiosInterceptor(client)
  return client
}

export const apiClient = (type: ContentType, timeout = type === 'json' ? JSON_TIMEOUT_MS : FILE_UPLOAD_TIMEOUT_MS): AxiosInstance => axiosInstance(API_URL, type, timeout)
