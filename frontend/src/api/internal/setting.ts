import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { ErrorOut } from 'types/internal/common'
import { SettingProfileOut, SettingProfileIn, SettingMypageOut, SettingMypageIn, SettingCustomOut, SettingCustomIn, SettingCustomAiIn, SettingNotificationOut, SettingNotificationIn } from 'types/internal/user'
import { apiSettingProfile, apiSettingMypage, apiSettingCustom, apiSettingCustomAi, apiSettingNotification } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getSettingProfile = async (): Promise<ApiOut<SettingProfileOut>> => {
  return await apiOut(apiClient('json').get(apiSettingProfile))
}

export const putSettingProfile = async (request: SettingProfileIn): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('form').put(apiSettingProfile, camelSnake(request)))
}

export const getSettingMypage = async (): Promise<ApiOut<SettingMypageOut>> => {
  return await apiOut(apiClient('json').get(apiSettingMypage))
}

export const putSettingMypage = async (request: SettingMypageIn): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('form').put(apiSettingMypage, camelSnake(request)))
}

export const getSettingCustom = async (): Promise<ApiOut<SettingCustomOut>> => {
  return await apiOut(apiClient('json').get(apiSettingCustom))
}

export const putSettingCustom = async (request: SettingCustomIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').put(apiSettingCustom, camelSnake(request)))
}

export const putSettingCustomAi = async (request: SettingCustomAiIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').put(apiSettingCustomAi, camelSnake(request)))
}

export const deleteSettingCustomAi = async (): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').delete(apiSettingCustomAi))
}

export const getSettingNotification = async (): Promise<ApiOut<SettingNotificationOut>> => {
  return await apiOut(apiClient('json').get(apiSettingNotification))
}

export const putSettingNotification = async (request: SettingNotificationIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').put(apiSettingNotification, camelSnake(request)))
}
