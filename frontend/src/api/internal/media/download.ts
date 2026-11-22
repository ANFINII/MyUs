import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { HiresUrlOut, PictureUrlOut } from 'types/internal/media/output'
import { apiHires, apiPictureUrl } from 'api/uri'

export const getHiresUrl = async (ulid: string): Promise<ApiOut<HiresUrlOut>> => {
  return await apiOut(apiClient('json').get(apiHires(ulid)))
}

export const getPictureUrl = async (ulid: string): Promise<ApiOut<PictureUrlOut>> => {
  return await apiOut(apiClient('json').get(apiPictureUrl(ulid)))
}
