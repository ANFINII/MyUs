import { CategoryOut } from 'api/schema/category'
import { ChannelOut } from 'api/schema/channel'
import { CommentOut } from 'api/schema/comment'
import { HashtagOut } from 'api/schema/hashtag'
import { MessageOut } from 'api/schema/message'
import { ProductOut } from 'api/schema/payment'
import { MediaUserOut } from 'api/schema/user'
import { AnalyticsSource, EncodeStatus, MediaType } from 'utils/constants/enum'

export interface MediaCreateIn {
  channelUlid: string
  categoryUlid: string
  title: string
  content: string
}

export interface MediaUpdateIn {
  categoryUlid: string
  title: string
  content: string
}

export interface MediaCreateOut {
  ulid: string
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
  mediaUser: MediaUserOut
  hashtags: HashtagOut[]
}

export interface MediaSeriesOut<T> {
  ulid: string
  title: string
  items: T[]
}

export interface VideoCreateIn extends MediaCreateIn {
  videoUpload: string
  isAdShown: boolean
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  image?: File
}

export interface VideoUploadCreateIn {
  channelUlid: string
  filename: string
  contentType: string
  size: number
}

export interface VideoUploadPartIn {
  token: string
  partNumbers: number[]
}

export interface VideoUpdateIn extends MediaUpdateIn {
  videoUpload: string
  isAdShown: boolean
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  image?: File
}

export interface VideoUploadOut {
  token: string
  partSize: number
  partCount: number
}

export interface VideoUploadPartOut {
  urls: string[]
}

export interface VideoOut extends MediaOut {
  image: string
  video: string
  convert: string
  encodeStatus: EncodeStatus
  isAdShown: boolean
}

export interface VideoListOut {
  total: number
  items: VideoOut[]
}

export interface VideoDetailOut extends MediaDetailOut {
  image: string
  video: string
  convert: string
  isAdShown: boolean
  comments: CommentOut[]
}

export interface VideoDetailsOut {
  detail: VideoDetailOut
  list: VideoOut[]
  series: MediaSeriesOut<VideoOut>
}

export interface AudioCreateIn extends MediaCreateIn {
  lyric: string
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  image?: File
  audio?: File
}

export interface AudioUpdateIn extends MediaUpdateIn {
  lyric: string
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  image?: File
  audio?: File
}

export interface HiresIn {
  price: number
  hires?: File
}

export interface HiresUrlOut {
  url: string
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

export interface AudioListOut {
  total: number
  items: AudioOut[]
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

export interface AudioDetailsOut {
  detail: AudioDetailOut
  list: AudioOut[]
  series: MediaSeriesOut<AudioOut>
}

export interface BlogCreateIn extends MediaCreateIn {
  richtext: string
  paidText: string
  price: number
  isPromotion: boolean
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  image?: File
}

export interface BlogUpdateIn extends MediaUpdateIn {
  richtext: string
  paidText: string
  price: number
  isPromotion: boolean
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  image?: File
}

export interface BlogOut extends MediaOut {
  richtext: string
  paidText: string
  image: string
  isPromotion: boolean
  product?: ProductOut
}

export interface BlogListOut {
  total: number
  items: BlogOut[]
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

export interface BlogDetailsOut {
  detail: BlogDetailOut
  list: BlogOut[]
  series: MediaSeriesOut<BlogOut>
}

export interface ComicCreateIn extends MediaCreateIn {
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  image?: File
  pages?: File[]
}

export interface ComicUpdateIn extends MediaUpdateIn {
  price: number
  freePages: number
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  pages: string[]
  image?: File
  newPages?: File[]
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

export interface ComicListOut {
  total: number
  items: ComicOut[]
}

export interface ComicDetailOut extends MediaDetailOut {
  image: string
  pageCount: number
  isPurchased: boolean
  pages: string[]
  comments: CommentOut[]
  product?: ProductOut
}

export interface ComicDetailsOut {
  detail: ComicDetailOut
  list: ComicOut[]
  series: MediaSeriesOut<ComicOut>
}

export interface PictureCreateIn extends MediaCreateIn {
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  images?: File[]
}

export interface PictureUpdateIn extends MediaUpdateIn {
  price: number
  isCommercial: boolean
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  images: string[]
  newImages?: File[]
}

export interface PictureUrlOut {
  urls: string[]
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

export interface PictureListOut {
  total: number
  items: PictureOut[]
}

export interface PictureDetailOut extends MediaDetailOut {
  image: string
  isCommercial: boolean
  isPurchased: boolean
  images: PictureImageOut[]
  comments: CommentOut[]
  product?: ProductOut
}

export interface PictureDetailsOut {
  detail: PictureDetailOut
  list: PictureOut[]
  series: MediaSeriesOut<PictureOut>
}

export interface ChatCreateIn extends MediaCreateIn {
  endsOn?: Date
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
}

export interface ChatUpdateIn extends MediaUpdateIn {
  price: number
  endsOn?: Date
  saleEndsOn?: Date
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
}

export interface ChatOut extends MediaOut {
  threadCount: number
  joinedCount: number
  endsOn?: Date
  saleEndsOn?: Date
  product?: ProductOut
}

export interface ChatListOut {
  total: number
  items: ChatOut[]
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

export interface ChatDetailsOut {
  detail: ChatDetailOut
  list: ChatOut[]
  series: MediaSeriesOut<ChatOut>
}

export interface MediaViewIn {
  ulid: string
  mediaType: MediaType
  source: AnalyticsSource
}

export interface MediaViewOut {
  viewCount: number
}

export interface HomeOut {
  videos: VideoOut[]
  audios: AudioOut[]
  blogs: BlogOut[]
  comics: ComicOut[]
  pictures: PictureOut[]
  chats: ChatOut[]
}
