import { AI_TIMEOUT_MS, apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { BlogAiFixIn, BlogAiFixOut, BlogAiFormatIn, BlogAiFormatOut, BlogAiProofreadIn, BlogAiProofreadOut } from 'api/schema/media'
import { apiBlogAiFix, apiBlogAiFormat, apiBlogAiProofread } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postBlogAiProofread = async (request: BlogAiProofreadIn): Promise<ApiOut<BlogAiProofreadOut>> => {
  return await apiOut(apiClient('json', AI_TIMEOUT_MS).post(apiBlogAiProofread, camelSnake({ ...request, provider: request.provider ?? null })))
}

export const postBlogAiFormat = async (request: BlogAiFormatIn): Promise<ApiOut<BlogAiFormatOut>> => {
  return await apiOut(apiClient('json', AI_TIMEOUT_MS).post(apiBlogAiFormat, camelSnake({ ...request, provider: request.provider ?? null })))
}

export const postBlogAiFix = async (request: BlogAiFixIn): Promise<ApiOut<BlogAiFixOut>> => {
  return await apiOut(apiClient('json', AI_TIMEOUT_MS).post(apiBlogAiFix, camelSnake({ ...request, provider: request.provider ?? null })))
}
