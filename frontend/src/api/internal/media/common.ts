import { apiClient, ZIP_TIMEOUT_MS } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { HiresListOut, HiresUrlOut, PictureUrlOut, VideoOut } from 'api/schema/media'
import { WatchHistoryDeleteIn, WatchHistoryIn, WatchHistoryListOut } from 'api/schema/media/collection/watchHistory'
import { WatchLaterIn, WatchLaterOut } from 'api/schema/media/collection/watchLater'
import { MediaLinkOut, MediaViewOut } from 'api/schema/media/common'
import { MediaViewIn } from 'api/schema/media/common'
import { apiHiresList, apiHires, apiHiresDownloadUrl, apiPictureDownloadUrl, apiMediaLink, apiMediaView, apiWatchLater, apiWatchHistory } from 'api/uri'
import { MediaType } from 'utils/constants/enum'
import { camelSnake } from 'utils/functions/convert'

export const getHiresList = async (): Promise<ApiOut<HiresListOut>> => {
  return await apiOut(apiClient('json').get(apiHiresList))
}

export const getHires = async (ulid: string): Promise<ApiOut<HiresUrlOut>> => {
  return await apiOut(apiClient('json').get(apiHires(ulid)))
}

export const getHiresDownloadUrl = async (ulid: string): Promise<ApiOut<HiresUrlOut>> => {
  return await apiOut(apiClient('json', ZIP_TIMEOUT_MS).get(apiHiresDownloadUrl(ulid)))
}

export const getPictureDownloadUrl = async (ulid: string): Promise<ApiOut<PictureUrlOut>> => {
  return await apiOut(apiClient('json', ZIP_TIMEOUT_MS).get(apiPictureDownloadUrl(ulid)))
}

export const getMediaLink = async (mediaType: MediaType, ulid: string): Promise<ApiOut<MediaLinkOut>> => {
  return await apiOut(apiClient('json').get(apiMediaLink, { params: camelSnake({ mediaType, ulid }) }))
}

export const postMediaView = async (request: MediaViewIn): Promise<ApiOut<MediaViewOut>> => {
  return await apiOut(apiClient('json').post(apiMediaView, camelSnake(request)))
}

export const postWatchLater = async (request: WatchLaterIn): Promise<ApiOut<WatchLaterOut>> => {
  return await apiOut(apiClient('json').post(apiWatchLater, camelSnake(request)))
}

export const getWatchLater = async (): Promise<ApiOut<VideoOut[]>> => {
  return await apiOut(apiClient('json').get(apiWatchLater))
}

export const getWatchHistory = async (params: WatchHistoryIn): Promise<ApiOut<WatchHistoryListOut>> => {
  return await apiOut(apiClient('json').get(apiWatchHistory, { params: camelSnake(params) }))
}

export const deleteWatchHistory = async (request: WatchHistoryDeleteIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').delete(apiWatchHistory, { data: request }))
}
