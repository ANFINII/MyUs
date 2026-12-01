import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { ChannelOut, ChannelCreateOut, ChannelIn } from 'types/internal/channel'
import { ErrorOut } from 'types/internal/common'
import { SubscribeIn, SubscribeOut } from 'types/internal/subscribe'
import { apiChannels, apiChannelSubscribe, apiChannel } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postChannel = async (request: ChannelIn): Promise<ApiOut<ChannelCreateOut>> => {
  return await apiOut(apiClient('form').post(apiChannels, camelSnake(request)))
}

export const getSubscribeChannels = async (): Promise<ApiOut<ChannelOut[]>> => {
  return await apiOut(apiClient('json').get(apiChannelSubscribe))
}

export const postSubscribeChannel = async (request: SubscribeIn): Promise<ApiOut<SubscribeOut>> => {
  return await apiOut(apiClient('json').post(apiChannelSubscribe, camelSnake(request)))
}

export const getChannels = async (): Promise<ApiOut<ChannelOut[]>> => {
  return await apiOut(apiClient('json').get(apiChannels))
}

export const putChannel = async (ulid: string, request: ChannelIn): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('form').put(apiChannel(ulid), camelSnake(request)))
}
