import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { SeriesDetail, SeriesList } from 'types/internal/series'
import { apiSeries, apiSeriesList } from 'api/uri'

export const getSeriesList = async (channelUlid: string): Promise<ApiOut<SeriesList>> => {
  return await apiOut(apiClient('json').get(apiSeriesList(channelUlid)))
}

export const getSeries = async (ulid: string): Promise<ApiOut<SeriesDetail>> => {
  return await apiOut(apiClient('json').get(apiSeries(ulid)))
}
