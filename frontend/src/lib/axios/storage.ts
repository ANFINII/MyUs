import axios from 'axios'
import { LARGE_UPLOAD_TIMEOUT_MS } from './internal'

const axiosInstance = () => {
  const client = axios.create({
    timeout: LARGE_UPLOAD_TIMEOUT_MS,
  })
  return client
}

export const apiStorageClient = axiosInstance()
