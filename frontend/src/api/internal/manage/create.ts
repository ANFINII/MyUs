import { LARGE_UPLOAD_TIMEOUT_MS, apiClient } from 'lib/axios/internal'
import { apiOut, ApiOut } from 'lib/error'
import { AdvertiseIn } from 'types/internal/advertise'
import { VideoIn, AudioIn, BlogIn, ComicIn, PictureIn, ChatIn } from 'types/internal/media/input'
import { MediaCreateOut } from 'types/internal/media/output'
import { apiManageAdvertises, apiVideos, apiAudios, apiBlogs, apiComics, apiPictures, apiChats } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'
import { datetimeISO, datetimeLocal } from 'utils/functions/datetime'

export const postVideoCreate = async (request: VideoIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form').post(apiVideos, camelSnake({ ...request, publishedAt: datetimeISO(request.publishedAt) })))
}

export const postAudioCreate = async (request: AudioIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form').post(apiAudios, camelSnake({ ...request, publishedAt: datetimeISO(request.publishedAt) })))
}

export const postBlogCreate = async (request: BlogIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form').post(apiBlogs, camelSnake({ ...request, publishedAt: datetimeISO(request.publishedAt) })))
}

export const postComicCreate = async (request: ComicIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form').post(apiComics, camelSnake({ ...request, publishedAt: datetimeISO(request.publishedAt) })))
}

export const postPictureCreate = async (request: PictureIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form', LARGE_UPLOAD_TIMEOUT_MS).post(apiPictures, camelSnake({ ...request, publishedAt: datetimeISO(request.publishedAt) })))
}

export const postChatCreate = async (request: ChatIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('json').post(apiChats, camelSnake({ ...request, publishedAt: datetimeISO(request.publishedAt), endsOn: request.endsOn ? datetimeLocal(request.endsOn).slice(0, 10) : null })))
}

export const postAdvertiseCreate = async (request: AdvertiseIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form').post(apiManageAdvertises, camelSnake({ ...request, endsOn: request.endsOn ? datetimeLocal(request.endsOn).slice(0, 10) : null })))
}
