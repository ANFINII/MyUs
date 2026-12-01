import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { MediaViewIn, MediaWatchIn } from 'types/internal/media/input'
import { MediaViewOut } from 'types/internal/media/output'
import { apiMediaView, apiMediaWatch } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postMediaView = async (request: MediaViewIn): Promise<ApiOut<MediaViewOut>> => {
  return await apiOut(apiClient('json').post(apiMediaView, camelSnake(request)))
}

export const postMediaWatch = async (request: MediaWatchIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiMediaWatch, camelSnake(request)))
}
