import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { SearchIn } from 'api/schema/common'
import { HomeOut, MediaMeListOut, VideoListOut, AudioListOut, BlogListOut, ComicListOut, PictureListOut, ChatListOut, VideoSearchIn, RankingIn, RankingOut } from 'api/schema/media'
import {
  apiHome,
  apiRanking,
  apiVideosMe,
  apiAudiosMe,
  apiBlogsMe,
  apiComicsMe,
  apiPicturesMe,
  apiChatsMe,
  apiVideos,
  apiAudios,
  apiBlogs,
  apiComics,
  apiPictures,
  apiChats,
} from 'api/uri'
import { MediaType } from 'utils/constants/enum'
import { assertUnexpected } from 'utils/functions/common'
import { camelSnake } from 'utils/functions/convert'

export const getHome = async (params: SearchIn): Promise<ApiOut<HomeOut>> => {
  return await apiOut(apiClient('json').get(apiHome, { params: camelSnake(params) }))
}

export const getRanking = async (params: RankingIn): Promise<ApiOut<RankingOut[]>> => {
  return await apiOut(apiClient('json').get(apiRanking, { params: camelSnake(params) }))
}

export const getVideosMe = async (params: VideoSearchIn): Promise<ApiOut<VideoListOut>> => {
  return await apiOut(apiClient('json').get(apiVideosMe, { params: camelSnake(params) }))
}

export const getAudiosMe = async (params: SearchIn): Promise<ApiOut<AudioListOut>> => {
  return await apiOut(apiClient('json').get(apiAudiosMe, { params: camelSnake(params) }))
}

export const getBlogsMe = async (params: SearchIn): Promise<ApiOut<BlogListOut>> => {
  return await apiOut(apiClient('json').get(apiBlogsMe, { params: camelSnake(params) }))
}

export const getComicsMe = async (params: SearchIn): Promise<ApiOut<ComicListOut>> => {
  return await apiOut(apiClient('json').get(apiComicsMe, { params: camelSnake(params) }))
}

export const getPicturesMe = async (params: SearchIn): Promise<ApiOut<PictureListOut>> => {
  return await apiOut(apiClient('json').get(apiPicturesMe, { params: camelSnake(params) }))
}

export const getChatsMe = async (params: SearchIn): Promise<ApiOut<ChatListOut>> => {
  return await apiOut(apiClient('json').get(apiChatsMe, { params: camelSnake(params) }))
}

export const getMediasMe = async (mediaType: MediaType, params: SearchIn): Promise<ApiOut<MediaMeListOut>> => {
  switch (mediaType) {
    case MediaType.Video:
      return await getVideosMe(params)
    case MediaType.Audio:
      return await getAudiosMe(params)
    case MediaType.Blog:
      return await getBlogsMe(params)
    case MediaType.Comic:
      return await getComicsMe(params)
    case MediaType.Picture:
      return await getPicturesMe(params)
    case MediaType.Chat:
      return await getChatsMe(params)
    default:
      return assertUnexpected(mediaType)
  }
}

export const getVideos = async (params: VideoSearchIn): Promise<ApiOut<VideoListOut>> => {
  return await apiOut(apiClient('json').get(apiVideos, { params: camelSnake(params) }))
}

export const getAudios = async (params: SearchIn): Promise<ApiOut<AudioListOut>> => {
  return await apiOut(apiClient('json').get(apiAudios, { params: camelSnake(params) }))
}

export const getBlogs = async (params: SearchIn): Promise<ApiOut<BlogListOut>> => {
  return await apiOut(apiClient('json').get(apiBlogs, { params: camelSnake(params) }))
}

export const getComics = async (params: SearchIn): Promise<ApiOut<ComicListOut>> => {
  return await apiOut(apiClient('json').get(apiComics, { params: camelSnake(params) }))
}

export const getPictures = async (params: SearchIn): Promise<ApiOut<PictureListOut>> => {
  return await apiOut(apiClient('json').get(apiPictures, { params: camelSnake(params) }))
}

export const getChats = async (params: SearchIn): Promise<ApiOut<ChatListOut>> => {
  return await apiOut(apiClient('json').get(apiChats, { params: camelSnake(params) }))
}
