import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { Hashtag, MediaHashtagsUpdateIn } from 'types/internal/hashtag'
import { apiMediaHashtag } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getHashtags = async (): Promise<ApiOut<Hashtag[]>> => {
  return await apiOut(apiClient('json').get(apiMediaHashtag))
}

export const putMediaHashtags = async (request: MediaHashtagsUpdateIn): Promise<ApiOut<Hashtag[]>> => {
  return await apiOut(apiClient('json').put(apiMediaHashtag, camelSnake(request)))
}
