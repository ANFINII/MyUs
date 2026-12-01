import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { ErrorOut } from 'types/internal/common'
import { SeriesCreateOut, SeriesDetailOut, SeriesCreateIn, SeriesListOut, SeriesUpdateIn } from 'types/internal/series'
import { apiSeriesListMe, apiSeriesMe, apiSeriesList, apiSeries } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getSeriesListMe = async (channelUlid: string): Promise<ApiOut<SeriesListOut>> => {
  return await apiOut(apiClient('json').get(apiSeriesListMe, { params: camelSnake({ channelUlid }) }))
}

export const getSeriesMe = async (ulid: string): Promise<ApiOut<SeriesDetailOut>> => {
  return await apiOut(apiClient('json').get(apiSeriesMe(ulid)))
}

export const getSeriesList = async (channelUlid: string): Promise<ApiOut<SeriesListOut>> => {
  return await apiOut(apiClient('json').get(apiSeriesList, { params: camelSnake({ channelUlid }) }))
}

export const getSeries = async (ulid: string): Promise<ApiOut<SeriesDetailOut>> => {
  return await apiOut(apiClient('json').get(apiSeries(ulid)))
}

export const postSeries = async (request: SeriesCreateIn): Promise<ApiOut<SeriesCreateOut>> => {
  return await apiOut(apiClient('json').post(apiSeriesList, camelSnake(request)))
}

export const putSeries = async (ulid: string, request: SeriesUpdateIn): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').put(apiSeries(ulid), camelSnake(request)))
}

export const deleteSeries = async (ulid: string): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').delete(apiSeries(ulid)))
}
