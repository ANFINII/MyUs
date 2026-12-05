import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { apiCategories } from 'api/uri'

export const getCategories = async (): Promise<ApiOut<CategoryOut[]>> => {
  return await apiOut(apiClient('json').get(apiCategories))
}
