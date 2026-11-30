import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { SeriesDetailOut, SeriesListOut } from 'types/internal/series'
import { apiSeries, apiSeriesList } from 'api/uri'

export const getSeriesList = async (channelUlid: string): Promise<ApiOut<SeriesListOut>> => {
  return await apiOut(apiClient('json').get(apiSeriesList(channelUlid)))
}

export const getSeries = async (ulid: string): Promise<ApiOut<SeriesDetailOut>> => {
  return await apiOut(apiClient('json').get(apiSeries(ulid)))
}
