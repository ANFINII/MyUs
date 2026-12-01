import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { HashtagOut, MediaHashtagsIn } from 'types/internal/hashtag'
import { apiHashtag } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getHashtags = async (): Promise<ApiOut<HashtagOut[]>> => {
  return await apiOut(apiClient('json').get(apiHashtag))
}

export const putMediaHashtags = async (request: MediaHashtagsIn): Promise<ApiOut<HashtagOut[]>> => {
  return await apiOut(apiClient('json').put(apiHashtag, camelSnake(request)))
}
