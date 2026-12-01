import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AnalyticsWatchIn } from 'types/internal/analytics'
import { apiAnalyticsWatch } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postAnalyticsWatch = async (request: AnalyticsWatchIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiAnalyticsWatch, camelSnake(request)))
}
