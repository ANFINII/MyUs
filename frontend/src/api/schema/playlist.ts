import { AudioOut } from 'api/schema/media'
import { AuthorOut } from 'api/schema/user'

export interface PlaylistCreateIn {
  audioUlid: string
  title: string
  isPublished: boolean
}

export interface PlaylistUpdateIn {
  thumbnailUlid: string
  audioUlids: string[]
  title: string
  description: string
  isPublished: boolean
}

export interface PlaylistAudioIn {
  audioUlid: string
}

export interface PlaylistOut {
  ulid: string
  audioUlids: string[]
  title: string
  description: string
  image: string
  count: number
  isPublished: boolean
  updatedAt: Date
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
