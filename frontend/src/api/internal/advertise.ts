import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AdvertiseSearchParams } from 'types/internal/advertise'
import { AdvertiseCreateIn, AdvertiseCreateOut, AdvertiseUpdateIn, AdvertiseOut, AdvertiseListOut, AdvertiseViewOut } from 'api/schema/advertise'
import { SuccessOut } from 'api/schema/common'
import { apiAdvertisesMe, apiAdvertises, apiAdvertise, apiGlobalAdvertises, apiPersonalAdvertises, apiAdvertiseView } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postAdvertise = async (request: AdvertiseCreateIn): Promise<ApiOut<AdvertiseCreateOut>> => {
  return await apiOut(apiClient('form').post(apiAdvertises, camelSnake({ ...request, endsOn: request.endsOn ?? null })))
}

export const getAdvertisesMe = async (params: AdvertiseSearchParams): Promise<ApiOut<AdvertiseListOut>> => {
  return await apiOut(apiClient('json').get(apiAdvertisesMe, { params }))
}

export const getPersonalAdvertises = async (userUlid: string): Promise<ApiOut<AdvertiseListOut>> => {
  return await apiOut(apiClient('json').get(apiPersonalAdvertises(userUlid)))
}

export const getGlobalAdvertises = async (isVideo: boolean): Promise<ApiOut<AdvertiseListOut>> => {
  return await apiOut(apiClient('json').get(apiGlobalAdvertises, { params: camelSnake({ isVideo }) }))
}

export const getAdvertise = async (ulid: string): Promise<ApiOut<AdvertiseOut>> => {
  return await apiOut(apiClient('json').get(apiAdvertise(ulid)))
}

export const putAdvertise = async (ulid: string, request: AdvertiseUpdateIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('form').put(apiAdvertise(ulid), camelSnake({ ...request, endsOn: request.endsOn ?? null })))
}

export const deleteAdvertises = async (ulids: string[]): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiAdvertises, { data: { ulids } }))
}

export const postAdvertiseView = async (ulid: string): Promise<ApiOut<AdvertiseViewOut>> => {
  return await apiOut(apiClient('json').post(apiAdvertiseView(ulid)))
}
