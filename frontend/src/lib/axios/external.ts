import axios from 'axios'
import { axiosInterceptor } from '.'
import { LARGE_UPLOAD_TIMEOUT_MS } from './internal'

const axiosInstance = (baseURL: string, contentType: string) => {
  const client = axios.create({
    baseURL,
    headers: { 'Content-Type': contentType },
    timeout: 5000,
  })
  axiosInterceptor(client)
  return client
}

export const apiAddressClient = axiosInstance('https://zipcloud.ibsnet.co.jp', 'application/json')
export const apiStorageClient = axios.create({ timeout: LARGE_UPLOAD_TIMEOUT_MS, transformResponse: (_, headers) => headers['etag'] ?? '' })
