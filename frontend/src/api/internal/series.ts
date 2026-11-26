import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { ChannelSeriesDetail, ChannelSeriesList } from 'types/internal/series'
import { apiSeries, apiSeriesList } from 'api/uri'

export const getSeriesList = async (channelUlid: string): Promise<ApiOut<ChannelSeriesList>> => {
  return await apiOut(apiClient('json').get(apiSeriesList(channelUlid)))
}

export const getSeries = async (ulid: string): Promise<ApiOut<ChannelSeriesDetail>> => {
  return await apiOut(apiClient('json').get(apiSeries(ulid)))
}
