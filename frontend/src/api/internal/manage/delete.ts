import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { ErrorOut } from 'types/internal/common'
import { apiVideos, apiAudios, apiHires, apiBlogs, apiComics, apiPictures, apiChats, apiManageAds } from 'api/uri'

export const deleteManageVideos = async (ulids: string[]): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').delete(apiVideos, { data: { ulids } }))
}

export const deleteManageAudios = async (ulids: string[]): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').delete(apiAudios, { data: { ulids } }))
}

export const deleteManageHires = async (ulid: string): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').delete(apiHires(ulid)))
}

export const deleteManageBlogs = async (ulids: string[]): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').delete(apiBlogs, { data: { ulids } }))
}

export const deleteManageComics = async (ulids: string[]): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').delete(apiComics, { data: { ulids } }))
}

export const deleteManagePictures = async (ulids: string[]): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').delete(apiPictures, { data: { ulids } }))
}

export const deleteManageChats = async (ulids: string[]): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').delete(apiChats, { data: { ulids } }))
}

export const deleteManageAds = async (ulids: string[]): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').delete(apiManageAds, { data: { ulids } }))
}
