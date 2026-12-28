import { AI_TIMEOUT_MS, apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { BlogAiDesignIn, BlogAiDesignOut, BlogAiTitleIn, BlogAiTitleOut, BlogAiFormatIn, BlogAiFormatOut, BlogAiProofreadIn, BlogAiProofreadOut, BlogAiWriteIn, BlogAiWriteOut } from 'api/schema/media'
import { apiBlogAiDesign, apiBlogAiTitle, apiBlogAiFormat, apiBlogAiProofread, apiBlogAiWrite } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postBlogAiProofread = async (request: BlogAiProofreadIn): Promise<ApiOut<BlogAiProofreadOut>> => {
  return await apiOut(apiClient('json', AI_TIMEOUT_MS).post(apiBlogAiProofread, camelSnake(request)))
}

export const postBlogAiFormat = async (request: BlogAiFormatIn): Promise<ApiOut<BlogAiFormatOut>> => {
  return await apiOut(apiClient('json', AI_TIMEOUT_MS).post(apiBlogAiFormat, camelSnake(request)))
}

export const postBlogAiDesign = async (request: BlogAiDesignIn): Promise<ApiOut<BlogAiDesignOut>> => {
  return await apiOut(apiClient('json', AI_TIMEOUT_MS).post(apiBlogAiDesign, camelSnake(request)))
}

export const postBlogAiTitle = async (request: BlogAiTitleIn): Promise<ApiOut<BlogAiTitleOut>> => {
  return await apiOut(apiClient('json', AI_TIMEOUT_MS).post(apiBlogAiTitle, camelSnake(request)))
}

export const postBlogAiWrite = async (request: BlogAiWriteIn): Promise<ApiOut<BlogAiWriteOut>> => {
  return await apiOut(apiClient('json', AI_TIMEOUT_MS).post(apiBlogAiWrite, camelSnake(request)))
}
