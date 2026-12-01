import { LARGE_UPLOAD_TIMEOUT_MS, apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { SuccessOut } from 'types/internal/common'
import { VideoUpdateIn, AudioUpdateIn, HiresIn, BlogUpdateIn, ComicUpdateIn, PictureUpdateIn, ChatUpdateIn } from 'types/internal/media/input'
import { apiVideo, apiAudio, apiHires, apiBlog, apiComic, apiPicture, apiChat } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const putVideo = async (ulid: string, request: VideoUpdateIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('form', LARGE_UPLOAD_TIMEOUT_MS).put(apiVideo(ulid), camelSnake(request)))
}

export const putAudio = async (ulid: string, request: AudioUpdateIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('form').put(apiAudio(ulid), camelSnake(request)))
}

export const putHires = async (ulid: string, request: HiresIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('form', LARGE_UPLOAD_TIMEOUT_MS).put(apiHires(ulid), camelSnake(request)))
}

export const putBlog = async (ulid: string, request: BlogUpdateIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('form').put(apiBlog(ulid), camelSnake(request)))
}

export const putComic = async (ulid: string, request: ComicUpdateIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('form').put(apiComic(ulid), camelSnake(request)))
}

export const putPicture = async (ulid: string, request: PictureUpdateIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('form', LARGE_UPLOAD_TIMEOUT_MS).put(apiPicture(ulid), camelSnake(request)))
}

export const putChat = async (ulid: string, request: ChatUpdateIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').put(apiChat(ulid), camelSnake({ ...request, endsOn: request.endsOn ?? null, saleEndsOn: request.saleEndsOn ?? null })))
}
