import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { QuipCreateIn, QuipListIn, QuipOut, QuipTimelineIn } from 'api/schema/quip'
import { apiQuip, apiQuips, apiQuipTimeline } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postQuip = async (request: QuipCreateIn): Promise<ApiOut<QuipOut>> => {
  return await apiOut(apiClient('form').post(apiQuips, camelSnake(request)))
}

export const getQuipTimeline = async (params: QuipTimelineIn): Promise<ApiOut<QuipOut[]>> => {
  return await apiOut(apiClient('json').get(apiQuipTimeline, { params }))
}

export const getQuips = async (params: QuipListIn): Promise<ApiOut<QuipOut[]>> => {
  return await apiOut(apiClient('json').get(apiQuips, { params }))
}

export const getQuip = async (ulid: string): Promise<ApiOut<QuipOut>> => {
  return await apiOut(apiClient('json').get(apiQuip(ulid)))
}

export const deleteQuip = async (ulid: string): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').delete(apiQuip(ulid)))
}
