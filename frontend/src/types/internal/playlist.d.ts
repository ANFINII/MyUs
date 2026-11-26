import { Audio } from 'types/internal/media/output'
import { Author } from 'types/internal/user'

export interface PlaylistIn {
  title: string
  isPublished: boolean
  audioUlid: string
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

export interface Playlist {
  ulid: string
  title: string
  description: string
  image: string
  isPublished: boolean
  count: number
  audioUlids: string[]
  updatedAt: string
}

export interface PlaylistList {
  items: Playlist[]
}

export interface PlaylistDetailOut {
  ulid: string
  title: string
  description: string
  image: string
  thumbnailUlid: string
  isPublished: boolean
  isOwner: boolean
  updatedAt: string
  author: Author
  audios: Audio[]
}

export interface PlaylistCreateOut {
  ulid: string
}
