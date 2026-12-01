import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AnalyticsParams } from 'types/internal/analytics'
import { AnalyticsWatchIn, AnalyticsOut, AnalyticsMediaOut } from 'api/schema/analytics'
import { apiAnalytics, apiAnalyticsMedia, apiAnalyticsWatch } from 'api/uri'
import { AnalyticsPeriod } from 'utils/constants/enum'
import { camelSnake } from 'utils/functions/convert'

export const getAnalytics = async (params: AnalyticsParams): Promise<ApiOut<AnalyticsOut>> => {
  return await apiOut(apiClient('json').get(apiAnalytics, { params: camelSnake(params) }))
}

export const getAnalyticsMedia = async (mediaType: string, ulid: string, period: AnalyticsPeriod): Promise<ApiOut<AnalyticsMediaOut>> => {
  return await apiOut(apiClient('json').get(apiAnalyticsMedia(mediaType, ulid), { params: { period } }))
}

export const postAnalyticsWatch = async (request: AnalyticsWatchIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiAnalyticsWatch, camelSnake(request)))
}
