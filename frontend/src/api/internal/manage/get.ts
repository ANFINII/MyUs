import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AdvertiseOut, AdvertiseListOut, AdvertiseSearchParams } from 'types/internal/advertise'
import { AnalyticsMediaOut, AnalyticsOut, AnalyticsParams } from 'types/internal/analytics'
import { VideoListOut, AudioListOut, BlogListOut, ComicListOut, PictureListOut, ChatListOut } from 'types/internal/media/output'
import { SearchParams, VideoOut, AudioOut, BlogOut, ComicOut, PictureOut, ChatOut } from 'types/internal/media/output'
import {
  apiManageVideos,
  apiManageVideo,
  apiManageAudios,
  apiManageAudio,
  apiManageBlogs,
  apiManageBlog,
  apiManageComics,
  apiManageComic,
  apiManagePictures,
  apiManagePicture,
  apiManageChats,
  apiManageChat,
  apiManageAds,
  apiManageAd,
  apiManageAnalytics,
  apiManageAnalyticsMedia,
} from 'api/uri'
import { AnalyticsPeriod } from 'utils/constants/enum'
import { camelSnake } from 'utils/functions/convert'

export const getManageVideos = async (params: SearchParams): Promise<ApiOut<VideoListOut>> => {
  return await apiOut(apiClient('json').get(apiManageVideos, { params }))
}

export const getManageAudios = async (params: SearchParams): Promise<ApiOut<AudioListOut>> => {
  return await apiOut(apiClient('json').get(apiManageAudios, { params }))
}

export const getManageBlogs = async (params: SearchParams): Promise<ApiOut<BlogListOut>> => {
  return await apiOut(apiClient('json').get(apiManageBlogs, { params }))
}

export const getManageComics = async (params: SearchParams): Promise<ApiOut<ComicListOut>> => {
  return await apiOut(apiClient('json').get(apiManageComics, { params }))
}

export const getManagePictures = async (params: SearchParams): Promise<ApiOut<PictureListOut>> => {
  return await apiOut(apiClient('json').get(apiManagePictures, { params }))
}

export const getManageChats = async (params: SearchParams): Promise<ApiOut<ChatListOut>> => {
  return await apiOut(apiClient('json').get(apiManageChats, { params }))
}

export const getManageVideo = async (ulid: string): Promise<ApiOut<VideoOut>> => {
  return await apiOut(apiClient('json').get(apiManageVideo(ulid)))
}

export const getManageAudio = async (ulid: string): Promise<ApiOut<AudioOut>> => {
  return await apiOut(apiClient('json').get(apiManageAudio(ulid)))
}

export const getManageBlog = async (ulid: string): Promise<ApiOut<BlogOut>> => {
  return await apiOut(apiClient('json').get(apiManageBlog(ulid)))
}

export const getManageComic = async (ulid: string): Promise<ApiOut<ComicOut>> => {
  return await apiOut(apiClient('json').get(apiManageComic(ulid)))
}

export const getManagePicture = async (ulid: string): Promise<ApiOut<PictureOut>> => {
  return await apiOut(apiClient('json').get(apiManagePicture(ulid)))
}

export const getManageChat = async (ulid: string): Promise<ApiOut<ChatOut>> => {
  return await apiOut(apiClient('json').get(apiManageChat(ulid)))
}

export const getManageAds = async (params: AdvertiseSearchParams): Promise<ApiOut<AdvertiseListOut>> => {
  return await apiOut(apiClient('json').get(apiManageAds, { params }))
}

export const getManageAd = async (ulid: string): Promise<ApiOut<AdvertiseOut>> => {
  return await apiOut(apiClient('json').get(apiManageAd(ulid)))
}

export const getManageAnalytics = async (params: AnalyticsParams): Promise<ApiOut<AnalyticsOut>> => {
  return await apiOut(apiClient('json').get(apiManageAnalytics, { params: camelSnake(params) }))
}

export const getManageAnalyticsMedia = async (mediaType: string, ulid: string, period: AnalyticsPeriod): Promise<ApiOut<AnalyticsMediaOut>> => {
  return await apiOut(apiClient('json').get(apiManageAnalyticsMedia(mediaType, ulid), { params: { period } }))
}
