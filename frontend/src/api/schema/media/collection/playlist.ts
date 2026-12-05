import { AudioOut } from 'api/schema/media/media'
import { AuthorOut } from 'api/schema/user/user'

export interface PlaylistCreateIn {
  audioUlid: string
  title: string
  isPublished: boolean
}

export interface PlaylistUpdateIn {
  thumbnailUlid: string
  title: string
  description: string
  isPublished: boolean
  audioUlids: string[]
}

export interface PlaylistAudioIn {
  audioUlid: string
}

export interface PlaylistOut {
  ulid: string
  title: string
  description: string
  image: string
  count: number
  isPublished: boolean
  updatedAt: Date
  audioUlids: string[]
}

export interface PlaylistListOut {
  items: PlaylistOut[]
}

export interface PlaylistDetailOut {
  ulid: string
  thumbnailUlid: string
  title: string
  description: string
  image: string
  isPublished: boolean
  isOwner: boolean
  updatedAt: Date
  author: AuthorOut
  audios: AudioOut[]
}

export interface PlaylistCreateOut {
  ulid: string
}
