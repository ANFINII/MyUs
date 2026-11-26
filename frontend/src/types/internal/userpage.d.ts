import { Channel } from 'types/internal/channel'
import { Video, Audio, Blog, Comic, Picture, Chat } from 'types/internal/media/output'

export interface UserpageOut {
  avatar: string
  banner: string
  nickname: string
  email: string
  bio: string
  measurementId: string
  dateJoined: string
  followerCount: number
  followingCount: number
  isFollow: boolean
  subscribeChannelUlids: string[]
  channels: Channel[]
}

export interface UserpageMedia {
  videos: Video[]
  audios: Audio[]
  blogs: Blog[]
  comics: Comic[]
  pictures: Picture[]
  chats: Chat[]
}
