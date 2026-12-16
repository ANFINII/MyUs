import { apiClient } from 'lib/axios/internal'
import { apiStorageClient } from 'lib/axios/storage'
import { ApiOut, apiOut } from 'lib/error'
import { VideoUploadCreateIn, VideoUploadPartIn } from 'api/schema/media'
import { VideoUploadOut, VideoUploadPartOut } from 'api/schema/media'
import { apiVideoUpload, apiVideoUploadPart } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postVideoUpload = async (request: VideoUploadCreateIn): Promise<ApiOut<VideoUploadOut>> => {
  return await apiOut(apiClient('json').post(apiVideoUpload, camelSnake(request)))
}

export const postVideoUploadPart = async (request: VideoUploadPartIn): Promise<ApiOut<VideoUploadPartOut>> => {
  return await apiOut(apiClient('json').post(apiVideoUploadPart, camelSnake(request)))
}

export const putVideoUploadPart = async (url: string, body: Blob, onProgress: (loaded: number) => void): Promise<ApiOut<void>> => {
  return await apiOut(apiStorageClient.put<void>(url, body, { headers: { 'Content-Type': 'application/octet-stream' }, onUploadProgress: (e) => onProgress(e.loaded) }))
}
