import { apiStorageClient } from 'lib/axios/external'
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

export const postVideoUploadComplete = async (request: VideoUploadCompleteIn): Promise<ApiOut<null>> => {
  return await apiOut(apiClient('json', LARGE_UPLOAD_TIMEOUT_MS).post(apiVideoUploadComplete, camelSnake(request)))
}

export const putVideoUploadPart = async (url: string, body: Blob, onProgress: (loaded: number) => void): Promise<ApiOut<string>> => {
  return await apiOut(apiStorageClient.put<string>(url, body, { onUploadProgress: (e) => onProgress(e.loaded), transformResponse: (_, headers) => headers['etag'] ?? '' }))
}
