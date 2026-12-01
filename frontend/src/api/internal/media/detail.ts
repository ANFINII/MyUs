import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { VideoOut, AudioOut, BlogOut, ComicOut, PictureOut, ChatOut } from 'types/internal/media/output'
import { VideoDetailsOut, AudioDetailsOut, BlogDetailsOut, ComicDetailsOut, PictureDetailsOut, ChatDetailsOut } from 'types/internal/media/output'
import { apiVideoMe, apiAudioMe, apiBlogMe, apiComicMe, apiPictureMe, apiChatMe, apiVideo, apiAudio, apiBlog, apiComic, apiPicture, apiChat } from 'api/uri'

export const getVideoMe = async (ulid: string): Promise<ApiOut<VideoOut>> => {
  return await apiOut(apiClient('json').get(apiVideoMe(ulid)))
}

export const getAudioMe = async (ulid: string): Promise<ApiOut<AudioOut>> => {
  return await apiOut(apiClient('json').get(apiAudioMe(ulid)))
}

export const getBlogMe = async (ulid: string): Promise<ApiOut<BlogOut>> => {
  return await apiOut(apiClient('json').get(apiBlogMe(ulid)))
}

export const getComicMe = async (ulid: string): Promise<ApiOut<ComicOut>> => {
  return await apiOut(apiClient('json').get(apiComicMe(ulid)))
}

export const getPictureMe = async (ulid: string): Promise<ApiOut<PictureOut>> => {
  return await apiOut(apiClient('json').get(apiPictureMe(ulid)))
}

export const getChatMe = async (ulid: string): Promise<ApiOut<ChatOut>> => {
  return await apiOut(apiClient('json').get(apiChatMe(ulid)))
}

export const getVideo = async (ulid: string): Promise<ApiOut<VideoDetailsOut>> => {
  return await apiOut(apiClient('json').get(apiVideo(ulid)))
}

export const getAudio = async (ulid: string): Promise<ApiOut<AudioDetailsOut>> => {
  return await apiOut(apiClient('json').get(apiAudio(ulid)))
}

export const getBlog = async (ulid: string): Promise<ApiOut<BlogDetailsOut>> => {
  return await apiOut(apiClient('json').get(apiBlog(ulid)))
}

export const getComic = async (ulid: string): Promise<ApiOut<ComicDetailsOut>> => {
  return await apiOut(apiClient('json').get(apiComic(ulid)))
}

export const getPicture = async (ulid: string): Promise<ApiOut<PictureDetailsOut>> => {
  return await apiOut(apiClient('json').get(apiPicture(ulid)))
}

export const getChat = async (ulid: string): Promise<ApiOut<ChatDetailsOut>> => {
  return await apiOut(apiClient('json').get(apiChat(ulid)))
}
