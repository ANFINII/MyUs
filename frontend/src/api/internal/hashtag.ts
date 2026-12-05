import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { HashtagOut, MediaHashtagsIn } from 'api/schema/media/metadata/hashtag'
import { apiHashtags } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getHashtags = async (): Promise<ApiOut<HashtagOut[]>> => {
  return await apiOut(apiClient('json').get(apiHashtags))
}

export const putHashtags = async (request: MediaHashtagsIn): Promise<ApiOut<HashtagOut[]>> => {
  return await apiOut(apiClient('json').put(apiHashtags, camelSnake(request)))
}
