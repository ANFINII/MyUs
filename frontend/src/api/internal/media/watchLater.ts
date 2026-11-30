import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { VideoOut } from 'types/internal/media/output'
import { WatchLaterIn } from 'types/internal/watchLater'
import { WatchLaterOut } from 'types/internal/watchLater'
import { apiWatchLater } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getWatchLaterVideos = async (): Promise<ApiOut<VideoOut[]>> => {
  return await apiOut(apiClient('json').get(apiWatchLater))
}

export const postWatchLater = async (request: WatchLaterIn): Promise<ApiOut<WatchLaterOut>> => {
  return await apiOut(apiClient('json').post(apiWatchLater, camelSnake(request)))
}
