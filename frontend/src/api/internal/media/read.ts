import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { MediaReadIn, MediaWatchIn } from 'types/internal/media/input'
import { MediaReadOut } from 'types/internal/media/output'
import { apiMediaRead, apiMediaWatch } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postMediaRead = async (request: MediaReadIn): Promise<ApiOut<MediaReadOut>> => {
  return await apiOut(apiClient('json').post(apiMediaRead, camelSnake(request)))
}

export const postMediaWatch = async (request: MediaWatchIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiMediaWatch, camelSnake(request)))
}
