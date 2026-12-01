import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { MediaViewIn } from 'api/schema/media'
import { HiresUrlOut, PictureUrlOut, MediaViewOut, VideoOut } from 'api/schema/media'
import { WatchLaterIn, WatchLaterOut } from 'api/schema/watchLater'
import { apiHires, apiPictureUrl, apiMediaView, apiWatchLater } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getHires = async (ulid: string): Promise<ApiOut<HiresUrlOut>> => {
  return await apiOut(apiClient('json').get(apiHires(ulid)))
}

export const getPictureUrl = async (ulid: string): Promise<ApiOut<PictureUrlOut>> => {
  return await apiOut(apiClient('json').get(apiPictureUrl(ulid)))
}

export const postMediaView = async (request: MediaViewIn): Promise<ApiOut<MediaViewOut>> => {
  return await apiOut(apiClient('json').post(apiMediaView, camelSnake(request)))
}

export const getWatchLater = async (): Promise<ApiOut<VideoOut[]>> => {
  return await apiOut(apiClient('json').get(apiWatchLater))
}

export const postWatchLater = async (request: WatchLaterIn): Promise<ApiOut<WatchLaterOut>> => {
  return await apiOut(apiClient('json').post(apiWatchLater, camelSnake(request)))
}
