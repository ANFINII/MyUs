import { LARGE_UPLOAD_TIMEOUT_MS, apiClient } from 'lib/axios/internal'
import { apiOut, ApiOut } from 'lib/error'
import { LiveCreateIn, LiveOwnerOut, LivePlaybackOut, LiveConfigOut } from 'api/schema/live'
import { MediaCreateOut } from 'api/schema/media/common'
import { apiLives, apiLiveMe, apiLive, apiLiveKey, apiLiveConfig } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postLive = async (request: LiveCreateIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form', LARGE_UPLOAD_TIMEOUT_MS).post(apiLives, camelSnake(request)))
}

export const getLiveMe = async (ulid: string): Promise<ApiOut<LiveOwnerOut>> => {
  return await apiOut(apiClient('json').get(apiLiveMe(ulid)))
}

export const getLive = async (ulid: string): Promise<ApiOut<LivePlaybackOut>> => {
  return await apiOut(apiClient('json').get(apiLive(ulid)))
}

export const postLiveKey = async (ulid: string): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiLiveKey(ulid)))
}

export const getLiveConfig = async (): Promise<ApiOut<LiveConfigOut>> => {
  return await apiOut(apiClient('json').get(apiLiveConfig))
}
