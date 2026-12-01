import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AdvertiseOut, AdvertiseListOut, AdvertiseSearchParams } from 'types/internal/advertise'
import { VideoListOut, AudioListOut, BlogListOut, ComicListOut, PictureListOut, ChatListOut } from 'types/internal/media/output'
import { SearchParams, VideoOut, AudioOut, BlogOut, ComicOut, PictureOut, ChatOut } from 'types/internal/media/output'
import {
  apiVideosMe,
  apiVideoMe,
  apiAudiosMe,
  apiAudioMe,
  apiBlogsMe,
  apiBlogMe,
  apiComicsMe,
  apiComicMe,
  apiPicturesMe,
  apiPictureMe,
  apiChatsMe,
  apiChatMe,
  apiManageAds,
  apiManageAd,
} from 'api/uri'

export const getManageVideos = async (params: SearchParams): Promise<ApiOut<VideoListOut>> => {
  return await apiOut(apiClient('json').get(apiVideosMe, { params }))
}

export const getManageAudios = async (params: SearchParams): Promise<ApiOut<AudioListOut>> => {
  return await apiOut(apiClient('json').get(apiAudiosMe, { params }))
}

export const getManageBlogs = async (params: SearchParams): Promise<ApiOut<BlogListOut>> => {
  return await apiOut(apiClient('json').get(apiBlogsMe, { params }))
}

export const getManageComics = async (params: SearchParams): Promise<ApiOut<ComicListOut>> => {
  return await apiOut(apiClient('json').get(apiComicsMe, { params }))
}

export const getManagePictures = async (params: SearchParams): Promise<ApiOut<PictureListOut>> => {
  return await apiOut(apiClient('json').get(apiPicturesMe, { params }))
}

export const getManageChats = async (params: SearchParams): Promise<ApiOut<ChatListOut>> => {
  return await apiOut(apiClient('json').get(apiChatsMe, { params }))
}

export const getManageVideo = async (ulid: string): Promise<ApiOut<VideoOut>> => {
  return await apiOut(apiClient('json').get(apiVideoMe(ulid)))
}

export const getManageAudio = async (ulid: string): Promise<ApiOut<AudioOut>> => {
  return await apiOut(apiClient('json').get(apiAudioMe(ulid)))
}

export const getManageBlog = async (ulid: string): Promise<ApiOut<BlogOut>> => {
  return await apiOut(apiClient('json').get(apiBlogMe(ulid)))
}

export const getManageComic = async (ulid: string): Promise<ApiOut<ComicOut>> => {
  return await apiOut(apiClient('json').get(apiComicMe(ulid)))
}

export const getManagePicture = async (ulid: string): Promise<ApiOut<PictureOut>> => {
  return await apiOut(apiClient('json').get(apiPictureMe(ulid)))
}

export const getManageChat = async (ulid: string): Promise<ApiOut<ChatOut>> => {
  return await apiOut(apiClient('json').get(apiChatMe(ulid)))
}

export const getManageAds = async (params: AdvertiseSearchParams): Promise<ApiOut<AdvertiseListOut>> => {
  return await apiOut(apiClient('json').get(apiManageAds, { params }))
}

export const getManageAd = async (ulid: string): Promise<ApiOut<AdvertiseOut>> => {
  return await apiOut(apiClient('json').get(apiManageAd(ulid)))
}
