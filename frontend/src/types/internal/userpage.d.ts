import { ChannelOut } from 'types/internal/channel'
import { VideoOut, AudioOut, BlogOut, ComicOut, PictureOut, ChatOut } from 'types/internal/media/output'

export interface UserpageOut {
  avatar: string
  banner: string
  nickname: string
  email: string
  bio: string
  joinedAt: Date
  followerCount: number
  followeeCount: number
  isFollow: boolean
  subscribeChannelUlids: string[]
  channels: ChannelOut[]
}

export interface UserpageMediaOut {
  videos: VideoOut[]
  audios: AudioOut[]
  blogs: BlogOut[]
  comics: ComicOut[]
  pictures: PictureOut[]
  chats: ChatOut[]
}
