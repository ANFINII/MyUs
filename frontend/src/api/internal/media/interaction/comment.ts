import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { CommentOut, CommentCreateIn, CommentPinOut, CommentUpdateIn } from 'api/schema/media/interaction/comment'
import { apiComments, apiComment, apiCommentPin } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postComment = async (request: CommentCreateIn): Promise<ApiOut<CommentOut>> => {
  return await apiOut(apiClient('json').post(apiComments, camelSnake(request)))
}

export const putComment = async (ulid: string, request: CommentUpdateIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').put(apiComment(ulid), request))
}

export const deleteComment = async (ulid: string): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').delete(apiComment(ulid)))
}

export const postCommentPin = async (ulid: string): Promise<ApiOut<CommentPinOut>> => {
  return await apiOut(apiClient('json').post(apiCommentPin(ulid)))
}
