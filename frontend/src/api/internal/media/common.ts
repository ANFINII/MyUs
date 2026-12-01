import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { MediaViewIn, MediaWatchIn } from 'types/internal/media/input'
import { HiresUrlOut, PictureUrlOut, MediaViewOut, VideoOut } from 'types/internal/media/output'
import { WatchLaterIn, WatchLaterOut } from 'types/internal/watchLater'
import { apiHires, apiPictureUrl, apiMediaView, apiWatchLater, apiMediaWatch } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getHiresUrl = async (ulid: string): Promise<ApiOut<HiresUrlOut>> => {
  return await apiOut(apiClient('json').get(apiHires(ulid)))
}

export const getPictureUrl = async (ulid: string): Promise<ApiOut<PictureUrlOut>> => {
  return await apiOut(apiClient('json').get(apiPictureUrl(ulid)))
}

export const postMediaView = async (request: MediaViewIn): Promise<ApiOut<MediaViewOut>> => {
  return await apiOut(apiClient('json').post(apiMediaView, camelSnake(request)))
}

export const getWatchLaterVideos = async (): Promise<ApiOut<VideoOut[]>> => {
  return await apiOut(apiClient('json').get(apiWatchLater))
}

export const postWatchLater = async (request: WatchLaterIn): Promise<ApiOut<WatchLaterOut>> => {
  return await apiOut(apiClient('json').post(apiWatchLater, camelSnake(request)))
}

export const postMediaWatch = async (request: MediaWatchIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiMediaWatch, camelSnake(request)))
}
