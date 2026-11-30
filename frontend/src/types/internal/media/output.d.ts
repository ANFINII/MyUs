import { CategoryOut } from 'types/internal/category'
import { ChannelOut } from 'types/internal/channel'
import { CommentOut } from 'types/internal/comment'
import { HashtagOut } from 'types/internal/hashtag'
import { MessageOut } from 'types/internal/message'
import { ProductOut } from 'types/internal/payment'
import { EncodeStatus, MediaSort } from 'utils/constants/enum'

export interface Search {
  name?: string
  count: number
}

export interface SearchParams {
  search?: string
  limit?: number
  offset?: number
  channel?: string
  sort?: MediaSort
}

export interface MediaUserOut {
  isLike: boolean
  isSubscribe: boolean
  isMember: boolean
}

export interface WatchLaterOut {
  isWatchLater: boolean
}

export interface MediaOut {
  ulid: string
  title: string
  content: string
  viewCount: number
  likeCount: number
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  createdAt: Date
  updatedAt: Date
  channel: ChannelOut
  category: CategoryOut
}

export interface MediaDetailOut {
  ulid: string
  title: string
  content: string
  viewCount: number
  likeCount: number
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  createdAt: Date
  updatedAt: Date
  channel: ChannelOut
  hashtags: HashtagOut[]
  mediaUser: MediaUserOut
}

export interface VideoOut extends MediaOut {
  image: string
  video: string
  convert: string
  encodeStatus: EncodeStatus
  isAdShown: boolean
}

export interface HiresOut {
  sampleRate: number
  bitDepth: number
}

export interface AudioOut extends MediaOut {
  lyric: string
  image: string
  audio: string
  gain: number
  encodeStatus: EncodeStatus
  hires?: HiresOut
  product?: ProductOut
}

export interface HiresUrlOut {
  url: string
}

export interface BlogOut extends MediaOut {
  richtext: string
  paidText: string
  image: string
  isPromotion: boolean
  product?: ProductOut
}

export interface ComicPageOut {
  path: string
  url: string
}

export interface ComicOut extends MediaOut {
  image: string
  freePages: number
  pages: ComicPageOut[]
  product?: ProductOut
}

export interface PictureImageOut {
  path: string
  url: string
  format: string
  width: number
  height: number
}

export interface PictureOut extends MediaOut {
  image: string
  isCommercial: boolean
  images: PictureImageOut[]
  product?: ProductOut
}

export interface PictureUrlOut {
  urls: string[]
}

export interface ChatOut extends MediaOut {
  threadCount: number
  joinedCount: number
  endsOn?: Date
  saleEndsOn?: Date
  product?: ProductOut
}

export interface HomeOut {
  videos: VideoOut[]
  audios: AudioOut[]
  blogs: BlogOut[]
  comics: ComicOut[]
  pictures: PictureOut[]
  chats: ChatOut[]
}

export interface VideoListOut {
  items: VideoOut[]
  total: number
}

export interface AudioListOut {
  items: AudioOut[]
  total: number
}

export interface BlogListOut {
  items: BlogOut[]
  total: number
}

export interface ComicListOut {
  items: ComicOut[]
  total: number
}

export interface PictureListOut {
  items: PictureOut[]
  total: number
}

export interface ChatListOut {
  items: ChatOut[]
  total: number
}

export interface VideoDetailOut extends MediaDetailOut {
  image: string
  video: string
  convert: string
  isAdShown: boolean
  comments: CommentOut[]
}

export interface AudioDetailOut extends MediaDetailOut {
  lyric: string
  image: string
  audio: string
  gain: number
  isPurchased: boolean
  comments: CommentOut[]
  hires?: HiresOut
  product?: ProductOut
}

export interface BlogDetailOut extends MediaDetailOut {
  richtext: string
  paidText: string
  image: string
  isPromotion: boolean
  isPurchased: boolean
  comments: CommentOut[]
  product?: ProductOut
}

export interface ComicDetailOut extends MediaDetailOut {
  image: string
  pageCount: number
  isPurchased: boolean
  pages: string[]
  comments: CommentOut[]
  product?: ProductOut
}

export interface PictureDetailOut extends MediaDetailOut {
  image: string
  isCommercial: boolean
  isPurchased: boolean
  images: PictureImageOut[]
  comments: CommentOut[]
  product?: ProductOut
}

export interface ChatDetailOut extends MediaDetailOut {
  threadCount: number
  joinedCount: number
  isPurchased: boolean
  endsOn?: Date
  saleEndsOn?: Date
  expiresAt?: Date
  messages: MessageOut[]
  product?: ProductOut
}

export interface MediaSeries<T> {
  ulid: string
  title: string
  items: T[]
}

export interface VideoDetailsOut {
  detail: VideoDetailOut
  list: VideoOut[]
  series: MediaSeries<VideoOut>
}

export interface AudioDetailsOut {
  detail: AudioDetailOut
  list: AudioOut[]
  series: MediaSeries<AudioOut>
}

export interface BlogDetailsOut {
  detail: BlogDetailOut
  list: BlogOut[]
  series: MediaSeries<BlogOut>
}

export interface ComicDetailsOut {
  detail: ComicDetailOut
  list: ComicOut[]
  series: MediaSeries<ComicOut>
}

export interface PictureDetailsOut {
  detail: PictureDetailOut
  list: PictureOut[]
  series: MediaSeries<PictureOut>
}

export interface ChatDetailsOut {
  detail: ChatDetailOut
  list: ChatOut[]
  series: MediaSeries<ChatOut>
}

export interface MediaCreateOut {
  ulid: string
}

export interface VideoUploadOut {
  token: string
  partSize: number
  partCount: number
}

export interface VideoUploadPartOut {
  urls: string[]
}

export interface MediaReadOut {
  viewCount: number
}
