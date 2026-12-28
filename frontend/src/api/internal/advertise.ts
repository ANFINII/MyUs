import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AdvertiseCreateIn, AdvertiseCreateOut, AdvertiseUpdateIn, AdvertiseOut, AdvertiseListOut, AdvertiseViewOut, AdvertiseLogIn, AdvertiseReportOut, AdvertiseSearchIn } from 'api/schema/advertise'
import { BulkDeleteIn, SuccessOut } from 'api/schema/common'
import { apiAdvertisesMe, apiAdvertises, apiAdvertise, apiAdvertisesGlobal, apiAdvertisesPersonal, apiAdvertiseView, apiAdvertiseLog, apiAdvertiseReport, apiAdvertiseCancel } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postAdvertise = async (request: AdvertiseCreateIn): Promise<ApiOut<AdvertiseCreateOut>> => {
  return await apiOut(apiClient('form').post(apiAdvertises, camelSnake(request)))
}

export const getAdvertisesMe = async (params: AdvertiseSearchIn): Promise<ApiOut<AdvertiseListOut>> => {
  return await apiOut(apiClient('json').get(apiAdvertisesMe, { params }))
}

export const getPersonalAdvertises = async (userUlid: string): Promise<ApiOut<AdvertiseListOut>> => {
  return await apiOut(apiClient('json').get(apiAdvertisesPersonal(userUlid)))
}

export const getGlobalAdvertises = async (isVideo: boolean): Promise<ApiOut<AdvertiseListOut>> => {
  return await apiOut(apiClient('json').get(apiAdvertisesGlobal, { params: camelSnake({ isVideo }) }))
}

export const getAdvertise = async (ulid: string): Promise<ApiOut<AdvertiseOut>> => {
  return await apiOut(apiClient('json').get(apiAdvertise(ulid)))
}

export const putAdvertise = async (ulid: string, request: AdvertiseUpdateIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('form').put(apiAdvertise(ulid), camelSnake(request)))
}

export const postAdvertiseCancel = async (ulid: string): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').post(apiAdvertiseCancel(ulid)))
}

export const deleteAdvertises = async (request: BulkDeleteIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiAdvertises, { data: request }))
}

export const postAdvertiseView = async (ulid: string): Promise<ApiOut<AdvertiseViewOut>> => {
  return await apiOut(apiClient('json').post(apiAdvertiseView(ulid)))
}

export const postAdvertiseLog = async (ulid: string, request: AdvertiseLogIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiAdvertiseLog(ulid), camelSnake(request)))
}

export const getAdvertiseReport = async (ulid: string): Promise<ApiOut<AdvertiseReportOut>> => {
  return await apiOut(apiClient('json').get(apiAdvertiseReport(ulid)))
}
