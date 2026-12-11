import { AI_TIMEOUT_MS, apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { BlogAiProofreadIn, BlogAiProofreadOut } from 'api/schema/media'
import { apiBlogAiProofread } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postBlogAiProofread = async (request: BlogAiProofreadIn): Promise<ApiOut<BlogAiProofreadOut>> => {
  return await apiOut(apiClient('json', AI_TIMEOUT_MS).post(apiBlogAiProofread, camelSnake(request)))
}
