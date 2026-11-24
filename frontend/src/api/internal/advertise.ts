import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AdvertiseList } from 'types/internal/advertise'
import { apiAdvertiseGlobal, apiAdvertiseRead, apiAdvertiseUser } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getGlobalAdvertises = async (categoryUlid: string): Promise<ApiOut<AdvertiseList>> => {
  return await apiOut(apiClient('json').get(apiAdvertiseGlobal, { params: camelSnake({ categoryUlid }) }))
}

export const getUserAdvertises = async (userUlid: string): Promise<ApiOut<AdvertiseList>> => {
  return await apiOut(apiClient('json').get(apiAdvertiseUser(userUlid)))
}

export const postAdvertiseRead = async (ulid: string): Promise<ApiOut<{ read: number }>> => {
  return await apiOut(apiClient('json').post(apiAdvertiseRead(ulid)))
}
