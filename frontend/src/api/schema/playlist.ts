import { AudioOut } from 'api/schema/media'
import { AuthorOut } from 'api/schema/user'

export interface PlaylistCreateIn {
  title: string
  isPublished: boolean
  audioUlid: string
}

export interface PlaylistCreateOut {
  ulid: string
}

export interface PlaylistUpdateIn {
  title: string
  description: string
  thumbnailUlid: string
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
  isPublished: boolean
  count: number
  updatedAt: Date
  audioUlids: string[]
}

export interface PlaylistListOut {
  items: PlaylistOut[]
}

export interface PlaylistDetailOut {
  ulid: string
  title: string
  description: string
  image: string
  thumbnailUlid: string
  isPublished: boolean
  isOwner: boolean
  updatedAt: Date
  author: AuthorOut
  audios: AudioOut[]
}
