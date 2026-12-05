import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { LikeCommentIn, LikeMediaIn, LikeOut } from 'api/schema/media/interaction/like'
import { apiLikeComment, apiLikeMedia } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postLikeMedia = async (request: LikeMediaIn): Promise<ApiOut<LikeOut>> => {
  return await apiOut(apiClient('json').post(apiLikeMedia, camelSnake(request)))
}

export const postLikeComment = async (request: LikeCommentIn): Promise<ApiOut<LikeOut>> => {
  return await apiOut(apiClient('json').post(apiLikeComment, camelSnake(request)))
}
