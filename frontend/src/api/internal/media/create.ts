import { LARGE_UPLOAD_TIMEOUT_MS, apiClient } from 'lib/axios/internal'
import { apiOut, ApiOut } from 'lib/error'
import { VideoCreateIn, AudioCreateIn, BlogCreateIn, ComicCreateIn, PictureCreateIn, ChatCreateIn } from 'api/schema/media'
import { MediaCreateOut } from 'api/schema/media/common'
import { apiVideos, apiAudios, apiBlogs, apiComics, apiPictures, apiChats } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postVideo = async (request: VideoCreateIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form', LARGE_UPLOAD_TIMEOUT_MS).post(apiVideos, camelSnake(request)))
}

export const postAudio = async (request: AudioCreateIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form').post(apiAudios, camelSnake(request)))
}

export const postBlog = async (request: BlogCreateIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form').post(apiBlogs, camelSnake(request)))
}

export const postComic = async (request: ComicCreateIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form').post(apiComics, camelSnake(request)))
}

export const postPicture = async (request: PictureCreateIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form', LARGE_UPLOAD_TIMEOUT_MS).post(apiPictures, camelSnake(request)))
}

export const postChat = async (request: ChatCreateIn): Promise<ApiOut<MediaCreateOut>> => {
  return await apiOut(apiClient('form').post(apiChats, camelSnake({ ...request, endsOn: request.endsOn ?? null, saleEndsOn: request.saleEndsOn ?? null })))
}
