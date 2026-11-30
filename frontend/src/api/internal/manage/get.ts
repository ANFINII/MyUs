import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { Advertise, AdvertiseList, AdvertiseSearchParams } from 'types/internal/advertise'
import { AnalyticsMediaOut, AnalyticsOut, AnalyticsParams } from 'types/internal/analytics'
import { VideoList, AudioList, BlogList, ComicList, PictureList, ChatList } from 'types/internal/media/output'
import { SearchParams, Video, Audio, Blog, Comic, Picture, Chat } from 'types/internal/media/output'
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

export const getManageVideos = async (params: SearchParams): Promise<ApiOut<VideoList>> => {
  return await apiOut(apiClient('json').get(apiManageVideos, { params }))
}

export const getManageAudios = async (params: SearchParams): Promise<ApiOut<AudioList>> => {
  return await apiOut(apiClient('json').get(apiManageAudios, { params }))
}

export const getManageBlogs = async (params: SearchParams): Promise<ApiOut<BlogList>> => {
  return await apiOut(apiClient('json').get(apiManageBlogs, { params }))
}

export const getManageComics = async (params: SearchParams): Promise<ApiOut<ComicList>> => {
  return await apiOut(apiClient('json').get(apiManageComics, { params }))
}

export const getManagePictures = async (params: SearchParams): Promise<ApiOut<PictureList>> => {
  return await apiOut(apiClient('json').get(apiManagePictures, { params }))
}

export const getManageChats = async (params: SearchParams): Promise<ApiOut<ChatList>> => {
  return await apiOut(apiClient('json').get(apiManageChats, { params }))
}

export const getManageVideo = async (ulid: string): Promise<ApiOut<Video>> => {
  return await apiOut(apiClient('json').get(apiManageVideo(ulid)))
}

export const getManageAudio = async (ulid: string): Promise<ApiOut<Audio>> => {
  return await apiOut(apiClient('json').get(apiManageAudio(ulid)))
}

export const getManageBlog = async (ulid: string): Promise<ApiOut<Blog>> => {
  return await apiOut(apiClient('json').get(apiManageBlog(ulid)))
}

export const getManageComic = async (ulid: string): Promise<ApiOut<Comic>> => {
  return await apiOut(apiClient('json').get(apiManageComic(ulid)))
}

export const getManagePicture = async (ulid: string): Promise<ApiOut<Picture>> => {
  return await apiOut(apiClient('json').get(apiManagePicture(ulid)))
}

export const getManageChat = async (ulid: string): Promise<ApiOut<Chat>> => {
  return await apiOut(apiClient('json').get(apiManageChat(ulid)))
}

export const getManageAds = async (params: AdvertiseSearchParams): Promise<ApiOut<AdvertiseList>> => {
  return await apiOut(apiClient('json').get(apiManageAds, { params }))
}

export const getManageAd = async (ulid: string): Promise<ApiOut<Advertise>> => {
  return await apiOut(apiClient('json').get(apiManageAd(ulid)))
}

export const getManageAnalytics = async (params: AnalyticsParams): Promise<ApiOut<AnalyticsOut>> => {
  return await apiOut(apiClient('json').get(apiManageAnalytics, { params: camelSnake(params) }))
}

export const getManageAnalyticsMedia = async (mediaType: string, ulid: string, period: AnalyticsPeriod): Promise<ApiOut<AnalyticsMediaOut>> => {
  return await apiOut(apiClient('json').get(apiManageAnalyticsMedia(mediaType, ulid), { params: { period } }))
}
