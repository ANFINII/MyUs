import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { BulkDeleteIn, SuccessOut } from 'api/schema/common'
import { apiVideos, apiAudios, apiHires, apiBlogs, apiComics, apiPictures, apiChats } from 'api/uri'

export const deleteVideos = async (request: BulkDeleteIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiVideos, { data: request }))
}

export const deleteAudios = async (request: BulkDeleteIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiAudios, { data: request }))
}

export const deleteHires = async (ulid: string): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiHires(ulid)))
}

export const deleteBlogs = async (request: BulkDeleteIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiBlogs, { data: request }))
}

export const deleteComics = async (request: BulkDeleteIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiComics, { data: request }))
}

export const deletePictures = async (request: BulkDeleteIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiPictures, { data: request }))
}

export const deleteChats = async (request: BulkDeleteIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiChats, { data: request }))
}
