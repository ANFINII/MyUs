import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AdvertiseList } from 'types/internal/advertise'
import { apiAdvertiseGlobal, apiAdvertiseRead, apiAdvertiseUser } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getGlobalAdvertises = async (isVideo: boolean): Promise<ApiOut<AdvertiseList>> => {
  return await apiOut(apiClient('json').get(apiAdvertiseGlobal, { params: camelSnake({ isVideo }) }))
}

export const getUserAdvertises = async (userUlid: string): Promise<ApiOut<AdvertiseList>> => {
  return await apiOut(apiClient('json').get(apiAdvertiseUser(userUlid)))
}

export const postAdvertiseRead = async (ulid: string): Promise<ApiOut<{ viewCount: number }>> => {
  return await apiOut(apiClient('json').post(apiAdvertiseRead(ulid)))
}
