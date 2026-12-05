import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { SuccessOut } from 'api/schema/common'
import { PlaylistListOut, PlaylistCreateIn, PlaylistCreateOut, PlaylistDetailOut, PlaylistUpdateIn, PlaylistAudioIn } from 'api/schema/media/collection/playlist'
import { apiPlaylistsMe, apiPlaylists, apiPlaylist, apiPlaylistAudios, apiPlaylistAudio } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postPlaylist = async (request: PlaylistCreateIn): Promise<ApiOut<PlaylistCreateOut>> => {
  return await apiOut(apiClient('json').post(apiPlaylists, camelSnake(request)))
}

export const getPlaylistsMe = async (): Promise<ApiOut<PlaylistListOut>> => {
  return await apiOut(apiClient('json').get(apiPlaylistsMe))
}

export const getPlaylists = async (userUlid: string): Promise<ApiOut<PlaylistListOut>> => {
  return await apiOut(apiClient('json').get(apiPlaylists, { params: { user: userUlid } }))
}

export const getPlaylist = async (ulid: string): Promise<ApiOut<PlaylistDetailOut>> => {
  return await apiOut(apiClient('json').get(apiPlaylist(ulid)))
}

export const putPlaylist = async (ulid: string, request: PlaylistUpdateIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').put(apiPlaylist(ulid), camelSnake(request)))
}

export const deletePlaylist = async (ulid: string): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiPlaylist(ulid)))
}

export const postPlaylistAudio = async (ulid: string, request: PlaylistAudioIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').post(apiPlaylistAudios(ulid), camelSnake(request)))
}

export const deletePlaylistAudio = async (ulid: string, audioUlid: string): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiPlaylistAudio(ulid, audioUlid)))
}
