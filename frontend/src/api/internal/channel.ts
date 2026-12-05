import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { ChannelArchiveIn, ChannelOut, ChannelCreateOut, ChannelIn } from 'api/schema/channel/channel'
import { SubscribeIn, SubscribeOut } from 'api/schema/channel/subscribe'
import { SuccessOut } from 'api/schema/common'
import { apiChannels, apiChannel, apiChannelArchive, apiChannelSubscribe } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postChannel = async (request: ChannelIn): Promise<ApiOut<ChannelCreateOut>> => {
  return await apiOut(apiClient('form').post(apiChannels, camelSnake(request)))
}

export const getChannels = async (): Promise<ApiOut<ChannelOut[]>> => {
  return await apiOut(apiClient('json').get(apiChannels))
}

export const putChannel = async (ulid: string, request: ChannelIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('form').put(apiChannel(ulid), camelSnake(request)))
}

export const putChannelArchive = async (ulid: string, request: ChannelArchiveIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').put(apiChannelArchive(ulid), camelSnake(request)))
}

export const postChannelSubscribe = async (request: SubscribeIn): Promise<ApiOut<SubscribeOut>> => {
  return await apiOut(apiClient('json').post(apiChannelSubscribe, camelSnake(request)))
}

export const getChannelSubscribe = async (): Promise<ApiOut<ChannelOut[]>> => {
  return await apiOut(apiClient('json').get(apiChannelSubscribe))
}
