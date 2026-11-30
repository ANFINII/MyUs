import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AdvertiseListOut } from 'types/internal/advertise'
import { apiAdGlobal, apiAdRead, apiAdUser } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getGlobalAds = async (isVideo: boolean): Promise<ApiOut<AdvertiseListOut>> => {
  return await apiOut(apiClient('json').get(apiAdGlobal, { params: camelSnake({ isVideo }) }))
}

export const getUserAds = async (userUlid: string): Promise<ApiOut<AdvertiseListOut>> => {
  return await apiOut(apiClient('json').get(apiAdUser(userUlid)))
}

export const postAdRead = async (ulid: string): Promise<ApiOut<{ viewCount: number }>> => {
  return await apiOut(apiClient('json').post(apiAdRead(ulid)))
}
