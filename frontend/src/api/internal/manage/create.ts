import { LARGE_UPLOAD_TIMEOUT_MS, apiClient } from 'lib/axios/internal'
import { apiOut, ApiOut } from 'lib/error'
import { AdvertiseCreateIn } from 'types/internal/advertise'
import { VideoCreateIn, AudioCreateIn, BlogCreateIn, ComicCreateIn, PictureCreateIn, ChatCreateIn } from 'types/internal/media/input'
import { MediaCreateOut } from 'types/internal/media/output'
import { apiManageAds, apiVideos, apiAudios, apiBlogs, apiComics, apiPictures, apiChats } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postVideoCreate = async (request: VideoCreateIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form').post(apiVideos, camelSnake(request)))
}

export const postAudioCreate = async (request: AudioCreateIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form').post(apiAudios, camelSnake(request)))
}

export const postBlogCreate = async (request: BlogCreateIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form').post(apiBlogs, camelSnake(request)))
}

export const postComicCreate = async (request: ComicCreateIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form').post(apiComics, camelSnake(request)))
}

export const postPictureCreate = async (request: PictureCreateIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form', LARGE_UPLOAD_TIMEOUT_MS).post(apiPictures, camelSnake(request)))
}

export const postChatCreate = async (request: ChatCreateIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('json').post(apiChats, camelSnake({ ...request, endsOn: request.endsOn ?? null })))
}

export const postAdCreate = async (request: AdvertiseCreateIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form').post(apiManageAds, camelSnake({ ...request, endsOn: request.endsOn ?? null })))
}
