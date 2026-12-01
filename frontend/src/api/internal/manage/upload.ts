import axios from 'axios'
import { err, ok } from 'neverthrow'
import { LARGE_UPLOAD_TIMEOUT_MS, apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { VideoUploadCompleteIn, VideoUploadCreateIn, VideoUploadPartIn } from 'types/internal/media/input'
import { VideoUploadOut, VideoUploadPartOut } from 'types/internal/media/output'
import { apiVideoUpload, apiVideoUploadComplete, apiVideoUploadPart } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postVideoUpload = async (request: VideoUploadCreateIn): Promise<ApiOut<VideoUploadOut>> => {
  return await apiOut(apiClient('json').post(apiVideoUpload, camelSnake(request)))
}

export const postVideoUploadPart = async (request: VideoUploadPartIn): Promise<ApiOut<VideoUploadPartOut>> => {
  return await apiOut(apiClient('json').post(apiVideoUploadPart, camelSnake(request)))
}

export const putVideoUploadPart = async (url: string, body: Blob, onProgress: (loaded: number) => void): Promise<ApiOut<string>> => {
  try {
    const res = await axios.put(url, body, { onUploadProgress: (e) => onProgress(e.loaded) })
    const etag = res.headers['etag']
    return typeof etag === 'string' && etag !== '' ? ok(etag) : err({ status: 500, message: 'error.uploadFailed' })
  } catch {
    return err({ status: 500, message: 'error.uploadFailed' })
  }
}

export const postVideoUploadComplete = async (request: VideoUploadCompleteIn): Promise<ApiOut<null>> => {
  return await apiOut(apiClient('json', LARGE_UPLOAD_TIMEOUT_MS).post(apiVideoUploadComplete, camelSnake(request)))
}
