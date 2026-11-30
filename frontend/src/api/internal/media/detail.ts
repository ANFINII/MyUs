import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { VideoDetailsOut, AudioDetailsOut, BlogDetailsOut, ComicDetailsOut, PictureDetailsOut, ChatDetailsOut } from 'types/internal/media/output'
import { apiVideo, apiAudio, apiBlog, apiComic, apiPicture, apiChat } from 'api/uri'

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
