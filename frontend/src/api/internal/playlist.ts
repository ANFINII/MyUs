import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { ErrorOut } from 'types/internal/common'
import { PlaylistCreateOut, PlaylistDetailOut, PlaylistCreateIn, PlaylistListOut, PlaylistAudioIn, PlaylistUpdateIn } from 'types/internal/playlist'
import { apiPlaylist, apiPlaylistAudio, apiPlaylistAudioDelete, apiPlaylists, apiUserPlaylists } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getPlaylists = async (): Promise<ApiOut<PlaylistListOut>> => {
  return await apiOut(apiClient('json').get(apiPlaylists))
}

export const getUserPlaylists = async (userUlid: string): Promise<ApiOut<PlaylistListOut>> => {
  return await apiOut(apiClient('json').get(apiUserPlaylists(userUlid)))
}

export const getPlaylist = async (ulid: string): Promise<ApiOut<PlaylistDetailOut>> => {
  return await apiOut(apiClient('json').get(apiPlaylist(ulid)))
}

export const postPlaylist = async (request: PlaylistCreateIn): Promise<ApiOut<PlaylistCreateOut>> => {
  return await apiOut(apiClient('json').post(apiPlaylists, camelSnake(request)))
}

export const putPlaylist = async (ulid: string, request: PlaylistUpdateIn): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').put(apiPlaylist(ulid), camelSnake(request)))
}

export const deletePlaylist = async (ulid: string): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').delete(apiPlaylist(ulid)))
}

export const postPlaylistAudio = async (ulid: string, request: PlaylistAudioIn): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').post(apiPlaylistAudio(ulid), camelSnake(request)))
}

export const deletePlaylistAudio = async (ulid: string, audioUlid: string): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').delete(apiPlaylistAudioDelete(ulid, audioUlid)))
}
