import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { SearchParams } from 'types/internal/search'
import { AdvertiseListOut } from 'api/schema/advertise'
import { SuccessOut } from 'api/schema/common'
import { FollowIn, FollowOut, FollowUserOut } from 'api/schema/follow'
import { NotificationIn, NotificationOut } from 'api/schema/notification'
import { LikeCommentIn, LikeMediaIn, LikeOut, SearchTagIn, SearchTagOut, UserOut } from 'api/schema/user'
import { UserpageMediaOut, UserpageOut } from 'api/schema/userpage'
import {
  apiFollowees,
  apiFollowers,
  apiFollow,
  apiLikeComment,
  apiLikeMedia,
  apiNotifications,
  apiSearchTags,
  apiUserMe,
  apiUserpage,
  apiUserpageView,
  apiUserpageMedia,
  apiUserpageAdvertises,
} from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getUserMe = async (): Promise<ApiOut<UserOut>> => {
  return await apiOut(apiClient('json').get(apiUserMe))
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
  return await apiOut(apiClient('json').get(apiUserpageAdvertises(ulid), { params }))
}

export const getSearchTags = async (): Promise<ApiOut<SearchTagOut[]>> => {
  return await apiOut(apiClient('json').get(apiSearchTags))
}

export const putSearchTags = async (tags: SearchTagIn[]): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').put(apiSearchTags, camelSnake(tags)))
}

export const postFollow = async (request: FollowIn): Promise<ApiOut<FollowOut>> => {
  return await apiOut(apiClient('json').post(apiFollow, camelSnake(request)))
}

export const getFollowers = async (params: SearchParams): Promise<ApiOut<FollowUserOut[]>> => {
  return await apiOut(apiClient('json').get(apiFollowers, { params }))
}

export const getFollowees = async (params: SearchParams): Promise<ApiOut<FollowUserOut[]>> => {
  return await apiOut(apiClient('json').get(apiFollowees, { params }))
}

export const postLikeMedia = async (request: LikeMediaIn): Promise<ApiOut<LikeOut>> => {
  return await apiOut(apiClient('json').post(apiLikeMedia, camelSnake(request)))
}

export const postLikeComment = async (request: LikeCommentIn): Promise<ApiOut<LikeOut>> => {
  return await apiOut(apiClient('json').post(apiLikeComment, camelSnake(request)))
}

export const getNotifications = async (): Promise<ApiOut<NotificationOut>> => {
  return await apiOut(apiClient('json').get(apiNotifications))
}

export const putNotification = async (ulid: string): Promise<ApiOut<SuccessOut>> => {
  const request: NotificationIn = { ulid }
  return await apiOut(apiClient('json').put(apiNotifications, camelSnake(request)))
}

export const deleteNotification = async (ulid: string): Promise<ApiOut<SuccessOut>> => {
  const request: NotificationIn = { ulid }
  return await apiOut(apiClient('json').delete(apiNotifications, { data: camelSnake(request) }))
}
