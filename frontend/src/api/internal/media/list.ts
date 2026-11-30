import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { SearchParams, HomeOut, VideoListOut, AudioListOut, BlogListOut, ComicListOut, PictureListOut, ChatListOut } from 'types/internal/media/output'
import { apiHome, apiVideos, apiAudios, apiBlogs, apiComics, apiPictures, apiChats } from 'api/uri'

export const getHome = async (params: SearchParams): Promise<ApiOut<HomeOut>> => {
  return await apiOut(apiClient('json').get(apiHome, { params }))
}

export const getVideos = async (params: SearchParams): Promise<ApiOut<VideoListOut>> => {
  return await apiOut(apiClient('json').get(apiVideos, { params }))
}

export const getAudios = async (params: SearchParams): Promise<ApiOut<AudioListOut>> => {
  return await apiOut(apiClient('json').get(apiAudios, { params }))
}

export const getBlogs = async (params: SearchParams): Promise<ApiOut<BlogListOut>> => {
  return await apiOut(apiClient('json').get(apiBlogs, { params }))
}

export const getComics = async (params: SearchParams): Promise<ApiOut<ComicListOut>> => {
  return await apiOut(apiClient('json').get(apiComics, { params }))
}

export const getPictures = async (params: SearchParams): Promise<ApiOut<PictureListOut>> => {
  return await apiOut(apiClient('json').get(apiPictures, { params }))
}

export const getChats = async (params: SearchParams): Promise<ApiOut<ChatListOut>> => {
  return await apiOut(apiClient('json').get(apiChats, { params }))
}
