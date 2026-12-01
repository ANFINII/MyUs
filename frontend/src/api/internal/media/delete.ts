import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { SuccessOut } from 'types/internal/common'
import { apiVideos, apiAudios, apiHires, apiBlogs, apiComics, apiPictures, apiChats } from 'api/uri'

export const deleteVideos = async (ulids: string[]): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiVideos, { data: { ulids } }))
}

export const deleteAudios = async (ulids: string[]): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiAudios, { data: { ulids } }))
}

export const deleteHires = async (ulid: string): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiHires(ulid)))
}

export const deleteBlogs = async (ulids: string[]): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiBlogs, { data: { ulids } }))
}

export const deleteComics = async (ulids: string[]): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiComics, { data: { ulids } }))
}

export const deletePictures = async (ulids: string[]): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiPictures, { data: { ulids } }))
}

export const deleteChats = async (ulids: string[]): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiChats, { data: { ulids } }))
}
