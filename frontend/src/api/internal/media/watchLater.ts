import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { WatchLaterIn } from 'types/internal/media/input'
import { VideoOut, WatchLaterOut } from 'types/internal/media/output'
import { apiWatchLater } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getWatchLaterVideos = async (): Promise<ApiOut<VideoOut[]>> => {
  return await apiOut(apiClient('json').get(apiWatchLater))
}

export const postWatchLater = async (request: WatchLaterIn): Promise<ApiOut<WatchLaterOut>> => {
  return await apiOut(apiClient('json').post(apiWatchLater, camelSnake(request)))
}
