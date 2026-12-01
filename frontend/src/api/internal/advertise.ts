import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AdvertiseCreateIn, AdvertiseUpdateIn, AdvertiseOut, AdvertiseListOut, AdvertiseSearchParams } from 'types/internal/advertise'
import { ErrorOut } from 'types/internal/common'
import { MediaCreateOut } from 'types/internal/media/output'
import { apiAdGlobal, apiAdRead, apiAdUser, apiManageAds, apiManageAd } from 'api/uri'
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

export const getManageAds = async (params: AdvertiseSearchParams): Promise<ApiOut<AdvertiseListOut>> => {
  return await apiOut(apiClient('json').get(apiManageAds, { params }))
}

export const getManageAd = async (ulid: string): Promise<ApiOut<AdvertiseOut>> => {
  return await apiOut(apiClient('json').get(apiManageAd(ulid)))
}

export const postAdCreate = async (request: AdvertiseCreateIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form').post(apiManageAds, camelSnake({ ...request, endsOn: request.endsOn ?? null })))
}

export const putManageAd = async (ulid: string, request: AdvertiseUpdateIn): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('form').put(apiManageAd(ulid), camelSnake({ ...request, endsOn: request.endsOn ?? null })))
}

export const deleteManageAds = async (ulids: string[]): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').delete(apiManageAds, { data: { ulids } }))
}
