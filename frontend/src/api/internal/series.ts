import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { ChannelSeriesDetail, ChannelSeriesList } from 'types/internal/series'
import { apiChannelSeries, apiSeries } from 'api/uri'

export const getChannelSeries = async (channelUlid: string): Promise<ApiOut<ChannelSeriesList>> => {
  return await apiOut(apiClient('json').get(apiChannelSeries(channelUlid)))
}

export const getSeries = async (ulid: string): Promise<ApiOut<ChannelSeriesDetail>> => {
  return await apiOut(apiClient('json').get(apiSeries(ulid)))
}
