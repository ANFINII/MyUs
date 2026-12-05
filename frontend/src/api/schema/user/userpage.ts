import { ChannelOut } from 'api/schema/channel/channel'
import { AudioOut, BlogOut, ChatOut, ComicOut, PictureOut, VideoOut } from 'api/schema/media/media'

export interface UserpageOut {
  avatar: string
  banner: string
  email: string
  nickname: string
  bio: string
  followerCount: number
  followeeCount: number
  isFollow: boolean
  joinedAt: Date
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
