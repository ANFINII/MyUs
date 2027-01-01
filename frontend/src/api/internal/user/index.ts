import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AdvertiseListOut } from 'api/schema/advertise'
import { SearchIn, SuccessOut } from 'api/schema/common'
import { SearchTagIn, SearchTagOut, UserOut } from 'api/schema/user'
import { FollowIn, FollowOut, FollowSearchIn, FollowUserOut } from 'api/schema/user/follow'
import { NotificationIn, NotificationOut } from 'api/schema/user/notification'
import { UserpageMediaOut, UserpageOut } from 'api/schema/user/userpage'
import {
  apiFollowees,
  apiFollowers,
  apiFollow,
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

export const getSearchTags = async (): Promise<ApiOut<SearchTagOut[]>> => {
  return await apiOut(apiClient('json').get(apiSearchTags))
}

export const putSearchTags = async (tags: SearchTagIn[]): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').put(apiSearchTags, camelSnake(tags)))
}

export const postFollow = async (request: FollowIn): Promise<ApiOut<FollowOut>> => {
  return await apiOut(apiClient('json').post(apiFollow, camelSnake(request)))
}

export const getFollowers = async (params: FollowSearchIn): Promise<ApiOut<FollowUserOut[]>> => {
  return await apiOut(apiClient('json').get(apiFollowers, { params: camelSnake(params) }))
}

export const getFollowees = async (params: FollowSearchIn): Promise<ApiOut<FollowUserOut[]>> => {
  return await apiOut(apiClient('json').get(apiFollowees, { params: camelSnake(params) }))
}

export const getNotifications = async (): Promise<ApiOut<NotificationOut>> => {
  return await apiOut(apiClient('json').get(apiNotifications))
}

export const putNotification = async (request: NotificationIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').put(apiNotifications, camelSnake(request)))
}

export const deleteNotification = async (request: NotificationIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiNotifications, { data: camelSnake(request) }))
}

export const getUserpage = async (ulid: string): Promise<ApiOut<UserpageOut>> => {
  return await apiOut(apiClient('json').get(apiUserpage(ulid)))
}

export const getUserpageMedia = async (ulid: string, channelUlid: string, params: SearchIn): Promise<ApiOut<UserpageMediaOut>> => {
  return await apiOut(apiClient('json').get(apiUserpageMedia(ulid), { params: { ...params, channel: channelUlid } }))
}

export const getUserpageAdvertises = async (ulid: string, params: SearchIn): Promise<ApiOut<AdvertiseListOut>> => {
  return await apiOut(apiClient('json').get(apiUserpageAdvertises(ulid), { params }))
}

export const postUserpageView = async (ulid: string): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiUserpageView(ulid)))
}
