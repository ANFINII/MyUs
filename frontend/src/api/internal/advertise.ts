import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AdvertiseCreateIn, AdvertiseUpdateIn, AdvertiseOut, AdvertiseListOut, AdvertiseSearchParams } from 'types/internal/advertise'
import { ErrorOut } from 'types/internal/common'
import { MediaCreateOut } from 'types/internal/media/output'
import { apiAdsMe, apiAdMe, apiAds, apiAd, apiAdGlobal, apiAdUser, apiAdRead } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getAdsMe = async (params: AdvertiseSearchParams): Promise<ApiOut<AdvertiseListOut>> => {
  return await apiOut(apiClient('json').get(apiAdsMe, { params }))
}

export const getAdMe = async (ulid: string): Promise<ApiOut<AdvertiseOut>> => {
  return await apiOut(apiClient('json').get(apiAdMe(ulid)))
}

export const postAdCreate = async (request: AdvertiseCreateIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form').post(apiAds, camelSnake({ ...request, endsOn: request.endsOn ?? null })))
}

export const putAd = async (ulid: string, request: AdvertiseUpdateIn): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('form').put(apiAd(ulid), camelSnake({ ...request, endsOn: request.endsOn ?? null })))
}

export const deleteAds = async (ulids: string[]): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').delete(apiAds, { data: { ulids } }))
}

export const getGlobalAds = async (isVideo: boolean): Promise<ApiOut<AdvertiseListOut>> => {
  return await apiOut(apiClient('json').get(apiAdGlobal, { params: camelSnake({ isVideo }) }))
}

export const getUserAds = async (userUlid: string): Promise<ApiOut<AdvertiseListOut>> => {
  return await apiOut(apiClient('json').get(apiAdUser(userUlid)))
}

export const postAdRead = async (ulid: string): Promise<ApiOut<{ viewCount: number }>> => {
  return await apiOut(apiClient('json').post(apiAdRead(ulid)))
}
