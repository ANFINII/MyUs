import { ChannelOut } from 'api/schema/channel'
import { AudioOut, BlogOut, ChatOut, ComicOut, PictureOut, VideoOut } from 'api/schema/media'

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
