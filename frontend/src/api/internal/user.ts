import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AdvertiseListOut } from 'types/internal/advertise'
import { SuccessOut } from 'types/internal/common'
import { FollowIn, FollowOut, FollowUserOut } from 'types/internal/follow'
import { SearchParams } from 'types/internal/media/output'
import { NotificationOut } from 'types/internal/notification'
import { LikeCommentIn, LikeMediaIn, LikeOut, SearchTagIn, SearchTagOut, UserOut } from 'types/internal/user'
import { UserpageMediaOut, UserpageOut } from 'types/internal/userpage'
import {
  apiFollowees,
  apiFollowers,
  apiFollow,
  apiLikeComment,
  apiLikeMedia,
  apiNotification,
  apiSearchTag,
  apiUser,
  apiUserpage,
  apiUserpageView,
  apiUserpageMedia,
  apiUserpageAdvertise,
} from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getUser = async (): Promise<ApiOut<UserOut>> => {
  return await apiOut(apiClient('json').get(apiUser))
}

export const getUserpage = async (ulid: string): Promise<ApiOut<UserpageOut>> => {
  return await apiOut(apiClient('json').get(apiUserpage(ulid)))
}

export const postUserpageView = async (ulid: string): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiUserpageView(ulid)))
}

export const getUserpageMedia = async (ulid: string, channelUlid: string, params: SearchParams): Promise<ApiOut<UserpageMediaOut>> => {
  return await apiOut(apiClient('json').get(apiUserpageMedia(ulid), { params: { ...params, channel: channelUlid } }))
}

export const getUserpageAdvertises = async (ulid: string, params: SearchParams): Promise<ApiOut<AdvertiseListOut>> => {
  return await apiOut(apiClient('json').get(apiUserpageAdvertise(ulid), { params }))
}

export const getSearchTag = async (): Promise<ApiOut<SearchTagOut[]>> => {
  return await apiOut(apiClient('json').get(apiSearchTag))
}

export const putSearchTag = async (tags: SearchTagIn[]): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').put(apiSearchTag, camelSnake(tags)))
}

export const getFollowees = async (params: SearchParams): Promise<ApiOut<FollowUserOut[]>> => {
  return await apiOut(apiClient('json').get(apiFollowees, { params }))
}

export const getFollowers = async (params: SearchParams): Promise<ApiOut<FollowUserOut[]>> => {
  return await apiOut(apiClient('json').get(apiFollowers, { params }))
}

export const postFollow = async (request: FollowIn): Promise<ApiOut<FollowOut>> => {
  return await apiOut(apiClient('json').post(apiFollow, camelSnake(request)))
}

export const postLikeMedia = async (request: LikeMediaIn): Promise<ApiOut<LikeOut>> => {
  return await apiOut(apiClient('json').post(apiLikeMedia, camelSnake(request)))
}

export const deleteLikeMedia = async (request: LikeMediaIn): Promise<ApiOut<LikeOut>> => {
  return await apiOut(apiClient('json').delete(apiLikeMedia, { data: camelSnake(request) }))
}

export const postLikeComment = async (request: LikeCommentIn): Promise<ApiOut<LikeOut>> => {
  return await apiOut(apiClient('json').post(apiLikeComment, camelSnake(request)))
}

export const deleteLikeComment = async (request: LikeCommentIn): Promise<ApiOut<LikeOut>> => {
  return await apiOut(apiClient('json').delete(apiLikeComment, { data: camelSnake(request) }))
}

export const getNotification = async (): Promise<ApiOut<NotificationOut>> => {
  return await apiOut(apiClient('json').get(apiNotification))
}

export const putNotification = async (ulid: string): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').put(apiNotification, camelSnake({ ulid })))
}

export const deleteNotification = async (ulid: string): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiNotification, { data: camelSnake({ ulid }) }))
}
