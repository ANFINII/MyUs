import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { SuccessOut } from 'api/schema/common'
import { UserProfileOut, UserProfileIn, UserMypageOut, UserMypageIn, UserCustomOut, UserCustomIn, UserCustomAiDeleteIn, UserCustomAiIn, UserNotificationOut, UserNotificationIn } from 'api/schema/user/setting'
import { apiSettingProfile, apiSettingMypage, apiSettingCustom, apiSettingCustomAi, apiSettingNotification } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getSettingProfile = async (): Promise<ApiOut<UserProfileOut>> => {
  return await apiOut(apiClient('json').get(apiSettingProfile))
}

export const putSettingProfile = async (request: UserProfileIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('form').put(apiSettingProfile, camelSnake(request)))
}

export const getSettingMypage = async (): Promise<ApiOut<UserMypageOut>> => {
  return await apiOut(apiClient('json').get(apiSettingMypage))
}

export const putSettingMypage = async (request: UserMypageIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('form').put(apiSettingMypage, camelSnake(request)))
}

export const getSettingCustom = async (): Promise<ApiOut<UserCustomOut>> => {
  return await apiOut(apiClient('json').get(apiSettingCustom))
}

export const putSettingCustom = async (request: UserCustomIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').put(apiSettingCustom, camelSnake({ ...request, aiProvider: request.aiProvider ?? null })))
}

export const putSettingCustomAi = async (request: UserCustomAiIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').put(apiSettingCustomAi, camelSnake(request)))
}

export const deleteSettingCustomAi = async (params: UserCustomAiDeleteIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').delete(apiSettingCustomAi, { params: camelSnake(params) }))
}

export const getSettingNotification = async (): Promise<ApiOut<UserNotificationOut>> => {
  return await apiOut(apiClient('json').get(apiSettingNotification))
}

export const putSettingNotification = async (request: UserNotificationIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').put(apiSettingNotification, camelSnake(request)))
}
