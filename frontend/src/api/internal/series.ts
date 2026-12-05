import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { SuccessOut } from 'api/schema/common'
import { SeriesCreateOut, SeriesDetailOut, SeriesCreateIn, SeriesListOut, SeriesUpdateIn } from 'api/schema/media/collection/series'
import { apiSeriesListMe, apiSeriesMe, apiSeriesList, apiSeries } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postSeries = async (request: SeriesCreateIn): Promise<ApiOut<SeriesCreateOut>> => {
  return await apiOut(apiClient('json').post(apiSeriesList, camelSnake(request)))
}

export const getSeriesListMe = async (channelUlid: string): Promise<ApiOut<SeriesListOut>> => {
  return await apiOut(apiClient('json').get(apiSeriesListMe, { params: { channel: channelUlid } }))
}

export const getSeriesMe = async (ulid: string): Promise<ApiOut<SeriesDetailOut>> => {
  return await apiOut(apiClient('json').get(apiSeriesMe(ulid)))
}

export const getSeriesList = async (channelUlid: string): Promise<ApiOut<SeriesListOut>> => {
  return await apiOut(apiClient('json').get(apiSeriesList, { params: { channel: channelUlid } }))
}

export const getSeries = async (ulid: string): Promise<ApiOut<SeriesDetailOut>> => {
  return await apiOut(apiClient('json').get(apiSeries(ulid)))
}

export const putSeries = async (ulid: string, request: SeriesUpdateIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').put(apiSeries(ulid), camelSnake(request)))
}

export const deleteSeries = async (ulid: string): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiSeries(ulid)))
}
