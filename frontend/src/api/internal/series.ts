import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { ErrorOut } from 'types/internal/common'
import { SeriesCreateOut, SeriesDetailOut, SeriesCreateIn, SeriesListOut, SeriesUpdateIn } from 'types/internal/series'
import { apiSeries, apiSeriesList, apiManageSeries, apiManageSeriesList } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getSeriesList = async (channelUlid: string): Promise<ApiOut<SeriesListOut>> => {
  return await apiOut(apiClient('json').get(apiSeriesList(channelUlid)))
}

export const getSeries = async (ulid: string): Promise<ApiOut<SeriesDetailOut>> => {
  return await apiOut(apiClient('json').get(apiSeries(ulid)))
}

export const getManageSeriesList = async (channelUlid: string): Promise<ApiOut<SeriesListOut>> => {
  return await apiOut(apiClient('json').get(apiManageSeriesList, { params: camelSnake({ channelUlid }) }))
}

export const getManageSeries = async (ulid: string): Promise<ApiOut<SeriesDetailOut>> => {
  return await apiOut(apiClient('json').get(apiManageSeries(ulid)))
}

export const postManageSeries = async (request: SeriesCreateIn): Promise<ApiOut<SeriesCreateOut>> => {
  return await apiOut(apiClient('json').post(apiManageSeriesList, camelSnake(request)))
}

export const putManageSeries = async (ulid: string, request: SeriesUpdateIn): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').put(apiManageSeries(ulid), camelSnake(request)))
}

export const deleteManageSeries = async (ulid: string): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').delete(apiManageSeries(ulid)))
}
