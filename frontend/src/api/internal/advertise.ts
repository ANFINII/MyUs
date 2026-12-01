import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AdvertiseCreateIn, AdvertiseUpdateIn, AdvertiseOut, AdvertiseListOut, AdvertiseViewOut, AdvertiseSearchParams } from 'types/internal/advertise'
import { ErrorOut } from 'types/internal/common'
import { MediaCreateOut } from 'types/internal/media/output'
import { apiAdvertisesMe, apiAdvertiseMe, apiAdvertises, apiAdvertise, apiAdvertiseGlobal, apiAdvertiseUser, apiAdvertiseView } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getAdvertisesMe = async (params: AdvertiseSearchParams): Promise<ApiOut<AdvertiseListOut>> => {
  return await apiOut(apiClient('json').get(apiAdvertisesMe, { params }))
}

export const getAdvertiseMe = async (ulid: string): Promise<ApiOut<AdvertiseOut>> => {
  return await apiOut(apiClient('json').get(apiAdvertiseMe(ulid)))
}

export const postAdvertiseCreate = async (request: AdvertiseCreateIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form').post(apiAdvertises, camelSnake({ ...request, endsOn: request.endsOn ?? null })))
}

export const putAdvertise = async (ulid: string, request: AdvertiseUpdateIn): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('form').put(apiAdvertise(ulid), camelSnake({ ...request, endsOn: request.endsOn ?? null })))
}

export const deleteAdvertises = async (ulids: string[]): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').delete(apiAdvertises, { data: { ulids } }))
}

export const getGlobalAdvertises = async (isVideo: boolean): Promise<ApiOut<AdvertiseListOut>> => {
  return await apiOut(apiClient('json').get(apiAdvertiseGlobal, { params: camelSnake({ isVideo }) }))
}

export const getUserAdvertises = async (userUlid: string): Promise<ApiOut<AdvertiseListOut>> => {
  return await apiOut(apiClient('json').get(apiAdvertiseUser(userUlid)))
}

export const postAdvertiseView = async (ulid: string): Promise<ApiOut<AdvertiseViewOut>> => {
  return await apiOut(apiClient('json').post(apiAdvertiseView(ulid)))
}
