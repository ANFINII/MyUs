import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AnalyticsAiHistoryCreateIn, AnalyticsAiHistoryIn, AnalyticsAiHistoryOut, AnalyticsAiOut, AnalyticsImpressionIn, AnalyticsIn, AnalyticsAiIn, AnalyticsCompareAiIn, AnalyticsWatchIn, AnalyticsOut, AnalyticsCompareIn, AnalyticsCompareOut, AnalyticsMediaOut } from 'api/schema/analytics'
import { apiAnalytics, apiAnalyticsAi, apiAnalyticsAiHistory, apiAnalyticsAiHistoryItem, apiAnalyticsCompare, apiAnalyticsCompareAi, apiAnalyticsImpression, apiAnalyticsMedia, apiAnalyticsMediaAi, apiAnalyticsWatch } from 'api/uri'
import { AiProvider, AnalyticsPeriod } from 'utils/constants/enum'
import { camelSnake } from 'utils/functions/convert'

export const getAnalytics = async (params: AnalyticsIn): Promise<ApiOut<AnalyticsOut>> => {
  return await apiOut(apiClient('json').get(apiAnalytics, { params: camelSnake(params) }))
}

export const getAnalyticsCompare = async (params: AnalyticsCompareIn): Promise<ApiOut<AnalyticsCompareOut>> => {
  return await apiOut(apiClient('json').get(apiAnalyticsCompare, { params: camelSnake(params) }))
}

export const getAnalyticsMedia = async (mediaType: string, ulid: string, period: AnalyticsPeriod): Promise<ApiOut<AnalyticsMediaOut>> => {
  return await apiOut(apiClient('json').get(apiAnalyticsMedia(mediaType, ulid), { params: { period } }))
}

export const postAnalyticsWatch = async (request: AnalyticsWatchIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiAnalyticsWatch, camelSnake(request)))
}

export const postAnalyticsImpression = async (request: AnalyticsImpressionIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiAnalyticsImpression, camelSnake(request)))
}

export const postAnalyticsCompareAi = async (request: AnalyticsCompareAiIn): Promise<ApiOut<AnalyticsAiOut>> => {
  return await apiOut(apiClient('json').post(apiAnalyticsCompareAi, camelSnake(request)))
}

export const postAnalyticsMediaAi = async (mediaType: string, ulid: string, period: AnalyticsPeriod, provider?: AiProvider): Promise<ApiOut<AnalyticsAiOut>> => {
  return await apiOut(apiClient('json').post(apiAnalyticsMediaAi(mediaType, ulid), null, { params: { period, provider } }))
}

export const postAnalyticsAi = async (request: AnalyticsAiIn): Promise<ApiOut<AnalyticsAiOut>> => {
  return await apiOut(apiClient('json').post(apiAnalyticsAi, camelSnake(request)))
}

export const getAnalyticsAiHistory = async (params: AnalyticsAiHistoryIn): Promise<ApiOut<AnalyticsAiHistoryOut[]>> => {
  return await apiOut(apiClient('json').get(apiAnalyticsAiHistory, { params: camelSnake(params) }))
}

export const postAnalyticsAiHistory = async (request: AnalyticsAiHistoryCreateIn): Promise<ApiOut<AnalyticsAiHistoryOut>> => {
  return await apiOut(apiClient('json').post(apiAnalyticsAiHistory, camelSnake(request)))
}

export const deleteAnalyticsAiHistory = async (ulid: string): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').delete(apiAnalyticsAiHistoryItem(ulid)))
}
