import { LARGE_UPLOAD_TIMEOUT_MS, apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AdvertiseUpdateIn } from 'types/internal/advertise'
import { ErrorOut } from 'types/internal/common'
import { VideoUpdateIn, AudioUpdateIn, HiresIn, BlogUpdateIn, ComicUpdateIn, PictureUpdateIn, ChatUpdateIn } from 'types/internal/media/input'
import { apiVideo, apiAudio, apiHires, apiBlog, apiComic, apiPicture, apiChat, apiManageAd } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const putManageVideo = async (ulid: string, request: VideoUpdateIn): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('form').put(apiVideo(ulid), camelSnake(request)))
}

export const putManageAudio = async (ulid: string, request: AudioUpdateIn): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('form').put(apiAudio(ulid), camelSnake(request)))
}

export const putManageHires = async (ulid: string, request: HiresIn): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('form', LARGE_UPLOAD_TIMEOUT_MS).put(apiHires(ulid), camelSnake(request)))
}

export const putManageBlog = async (ulid: string, request: BlogUpdateIn): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('form').put(apiBlog(ulid), camelSnake(request)))
}

export const putManageComic = async (ulid: string, request: ComicUpdateIn): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('form').put(apiComic(ulid), camelSnake(request)))
}

export const putManagePicture = async (ulid: string, request: PictureUpdateIn): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('form', LARGE_UPLOAD_TIMEOUT_MS).put(apiPicture(ulid), camelSnake(request)))
}

export const putManageChat = async (ulid: string, request: ChatUpdateIn): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').put(apiChat(ulid), camelSnake({ ...request, endsOn: request.endsOn ?? null, saleEndsOn: request.saleEndsOn ?? null })))
}

export const putManageAd = async (ulid: string, request: AdvertiseUpdateIn): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('form').put(apiManageAd(ulid), camelSnake({ ...request, endsOn: request.endsOn ?? null })))
}
