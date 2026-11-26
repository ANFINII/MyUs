import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AdvertiseList } from 'types/internal/advertise'
import { ErrorOut } from 'types/internal/common'
import { SearchParams } from 'types/internal/media/output'
import { Follow, FollowIn, FollowOut, LikeCommentIn, LikeMediaIn, LikeOut, NotificationOut, SearchTagIn, SearchTagOut, UserMe } from 'types/internal/user'
import { UserpageMedia, UserpageOut } from 'types/internal/userpage'
import {
  apiFollow,
  apiFollower,
  apiFollowUser,
  apiLikeComment,
  apiLikeMedia,
  apiNotification,
  apiNotificationConfirmed,
  apiNotificationDeleted,
  apiSearchTag,
  apiUser,
  apiUserpage,
  apiUserpageMedia,
  apiUserpageAdvertise,
} from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getUser = async (): Promise<ApiOut<UserMe>> => {
  return await apiOut(apiClient('json').get(apiUser))
}

export const getUserpage = async (ulid: string): Promise<ApiOut<UserpageOut>> => {
  return await apiOut(apiClient('json').get(apiUserpage(ulid)))
}

export const getUserpageMedia = async (ulid: string, channelUlid: string, params: SearchParams): Promise<ApiOut<UserpageMedia>> => {
  return await apiOut(apiClient('json').get(apiUserpageMedia(ulid, channelUlid), { params }))
}

export const getUserpageAdvertises = async (ulid: string, params: SearchParams): Promise<ApiOut<AdvertiseList>> => {
  return await apiOut(apiClient('json').get(apiUserpageAdvertise(ulid), { params }))
}

export const getSearchTag = async (): Promise<ApiOut<SearchTagOut[]>> => {
  return await apiOut(apiClient('json').get(apiSearchTag))
}

export const putSearchTag = async (tags: SearchTagIn[]): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').put(apiSearchTag, camelSnake(tags)))
}

export const getFollow = async (params: SearchParams): Promise<ApiOut<Follow[]>> => {
  return await apiOut(apiClient('json').get(apiFollow, { params }))
}

export const getFollower = async (params: SearchParams): Promise<ApiOut<Follow[]>> => {
  return await apiOut(apiClient('json').get(apiFollower, { params }))
}

export const postFollow = async (request: FollowIn): Promise<ApiOut<FollowOut>> => {
  return await apiOut(apiClient('json').post(apiFollowUser, camelSnake(request)))
}

export const postLikeMedia = async (request: LikeMediaIn): Promise<ApiOut<LikeOut>> => {
  return await apiOut(apiClient('json').post(apiLikeMedia, camelSnake(request)))
}

export const postLikeComment = async (request: LikeCommentIn): Promise<ApiOut<LikeOut>> => {
  return await apiOut(apiClient('json').post(apiLikeComment, camelSnake(request)))
}

export const getNotification = async (): Promise<ApiOut<NotificationOut>> => {
  return await apiOut(apiClient('json').get(apiNotification))
}

export const postNotificationConfirmed = async (ulid: string): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').post(apiNotificationConfirmed, camelSnake({ ulid })))
}

export const postNotificationDeleted = async (ulid: string): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').post(apiNotificationDeleted, camelSnake({ ulid })))
}
