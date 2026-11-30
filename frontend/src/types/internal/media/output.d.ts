import { Category } from 'types/internal/category'
import { Channel } from 'types/internal/channel'
import { Comment } from 'types/internal/comment'
import { Hashtag } from 'types/internal/hashtag'
import { Message } from 'types/internal/message'
import { Product } from 'types/internal/payment'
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

export interface MediaUser {
  isLike: boolean
  isSubscribe: boolean
  isMember: boolean
}

export interface WatchLaterOut {
  isWatchLater: boolean
}

export interface Media {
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
  channel: Channel
  category: Category
}

export interface MediaDetail {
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
  channel: Channel
  hashtags: Hashtag[]
  mediaUser: MediaUser
}

export interface Video extends Media {
  image: string
  video: string
  convert: string
  encodeStatus: EncodeStatus
  isAdShown: boolean
}

export interface Hires {
  sampleRate: number
  bitDepth: number
}

export interface Audio extends Media {
  lyric: string
  image: string
  audio: string
  gain: number
  encodeStatus: EncodeStatus
  hires?: Hires
  product?: Product
}

export interface HiresUrlOut {
  url: string
}

export interface Blog extends Media {
  richtext: string
  paidText: string
  image: string
  isPromotion: boolean
  product?: Product
}

export interface ComicPage {
  path: string
  url: string
}

export interface Comic extends Media {
  image: string
  freePages: number
  pages: ComicPage[]
  product?: Product
}

export interface PictureImage {
  path: string
  url: string
  format: string
  width: number
  height: number
}

export interface Picture extends Media {
  image: string
  isCommercial: boolean
  images: PictureImage[]
  product?: Product
}

export interface PictureUrlOut {
  urls: string[]
}

export interface Chat extends Media {
  threadCount: number
  joinedCount: number
  endsOn?: Date
  saleEndsOn?: Date
  product?: Product
}

export interface MediaHome {
  videos: Video[]
  audios: Audio[]
  blogs: Blog[]
  comics: Comic[]
  pictures: Picture[]
  chats: Chat[]
}

export interface VideoList {
  items: Video[]
  total: number
}

export interface AudioList {
  items: Audio[]
  total: number
}

export interface BlogList {
  items: Blog[]
  total: number
}

export interface ComicList {
  items: Comic[]
  total: number
}

export interface PictureList {
  items: Picture[]
  total: number
}

export interface ChatList {
  items: Chat[]
  total: number
}

export interface VideoDetail extends MediaDetail {
  image: string
  video: string
  convert: string
  isAdShown: boolean
  comments: Comment[]
}

export interface AudioDetail extends MediaDetail {
  lyric: string
  image: string
  audio: string
  gain: number
  isPurchased: boolean
  comments: Comment[]
  hires?: Hires
  product?: Product
}

export interface BlogDetail extends MediaDetail {
  richtext: string
  paidText: string
  image: string
  isPromotion: boolean
  isPurchased: boolean
  comments: Comment[]
  product?: Product
}

export interface ComicDetail extends MediaDetail {
  image: string
  pageCount: number
  isPurchased: boolean
  pages: string[]
  comments: Comment[]
  product?: Product
}

export interface PictureDetail extends MediaDetail {
  image: string
  isCommercial: boolean
  isPurchased: boolean
  images: PictureImage[]
  comments: Comment[]
  product?: Product
}

export interface ChatDetail extends MediaDetail {
  threadCount: number
  joinedCount: number
  isPurchased: boolean
  endsOn?: Date
  saleEndsOn?: Date
  expiresAt?: Date
  messages: Message[]
  product?: Product
}

export interface MediaSeries<T> {
  ulid: string
  title: string
  items: T[]
}

export interface VideoDetails {
  detail: VideoDetail
  list: Video[]
  series: MediaSeries<Video>
}

export interface AudioDetails {
  detail: AudioDetail
  list: Audio[]
  series: MediaSeries<Audio>
}

export interface BlogDetails {
  detail: BlogDetail
  list: Blog[]
  series: MediaSeries<Blog>
}

export interface ComicDetails {
  detail: ComicDetail
  list: Comic[]
  series: MediaSeries<Comic>
}

export interface PictureDetails {
  detail: PictureDetail
  list: Picture[]
  series: MediaSeries<Picture>
}

export interface ChatDetails {
  detail: ChatDetail
  list: Chat[]
  series: MediaSeries<Chat>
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
