import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AnalyticsWatchIn, AnalyticsParams, AnalyticsOut, AnalyticsMediaOut } from 'types/internal/analytics'
import { apiManageAnalytics, apiManageAnalyticsMedia, apiAnalyticsWatch } from 'api/uri'
import { AnalyticsPeriod } from 'utils/constants/enum'
import { camelSnake } from 'utils/functions/convert'

export const getManageAnalytics = async (params: AnalyticsParams): Promise<ApiOut<AnalyticsOut>> => {
  return await apiOut(apiClient('json').get(apiManageAnalytics, { params: camelSnake(params) }))
}

export const getManageAnalyticsMedia = async (mediaType: string, ulid: string, period: AnalyticsPeriod): Promise<ApiOut<AnalyticsMediaOut>> => {
  return await apiOut(apiClient('json').get(apiManageAnalyticsMedia(mediaType, ulid), { params: { period } }))
}

export const postAnalyticsWatch = async (request: AnalyticsWatchIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiAnalyticsWatch, camelSnake(request)))
}
