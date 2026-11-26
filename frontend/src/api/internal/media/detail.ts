import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { VideoDetails, AudioDetails, BlogDetails, ComicDetails, PictureDetails, ChatDetails } from 'types/internal/media/output'
import { apiVideo, apiAudio, apiBlog, apiComic, apiPicture, apiChat } from 'api/uri'

export const getVideo = async (ulid: string): Promise<ApiOut<VideoDetails>> => {
  return await apiOut(apiClient('json').get(apiVideo(ulid)))
}

export const getAudio = async (ulid: string): Promise<ApiOut<AudioDetails>> => {
  return await apiOut(apiClient('json').get(apiAudio(ulid)))
}

export const getBlog = async (ulid: string): Promise<ApiOut<BlogDetails>> => {
  return await apiOut(apiClient('json').get(apiBlog(ulid)))
}

export const getComic = async (ulid: string): Promise<ApiOut<ComicDetails>> => {
  return await apiOut(apiClient('json').get(apiComic(ulid)))
}

export const getPicture = async (ulid: string): Promise<ApiOut<PictureDetails>> => {
  return await apiOut(apiClient('json').get(apiPicture(ulid)))
}

export const getChat = async (ulid: string): Promise<ApiOut<ChatDetails>> => {
  return await apiOut(apiClient('json').get(apiChat(ulid)))
}
