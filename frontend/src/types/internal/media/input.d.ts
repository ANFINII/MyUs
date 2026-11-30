import { AnalyticsSource, MediaType } from 'utils/constants/enum'

export interface MediaIn {
  channelUlid: string
  categoryUlid: string
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  title: string
  content: string
}

export interface VideoIn extends MediaIn {
  isAdShown: boolean
  image?: File
  videoUpload: string
}

export interface VideoUploadIn {
  channelUlid: string
  filename: string
  contentType: string
  size: number
}

export interface VideoUploadPartIn {
  token: string
  partNumbers: number[]
}

export interface UploadPartIn {
  partNumber: number
  etag: string
}

export interface VideoUploadCompleteIn {
  token: string
  parts: UploadPartIn[]
}

export interface AudioIn extends MediaIn {
  lyric: string
  image?: File
  audio?: File
}

export interface BlogIn extends MediaIn {
  richtext: string
  paidText: string
  price: number
  isPromotion: boolean
  image?: File
}

export interface ComicIn extends MediaIn {
  image?: File
  pages?: File[]
}

export interface PictureIn extends MediaIn {
  images?: File[]
}

export interface ChatIn extends MediaIn {
  endsOn?: Date
}

export interface MediaUpdateIn {
  title: string
  content: string
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  categoryUlid: string
}

export interface VideoUpdateIn extends MediaUpdateIn {
  isAdShown: boolean
  image?: File
  videoUpload: string
}

export interface AudioUpdateIn extends MediaUpdateIn {
  lyric: string
  image?: File
  audio?: File
}

export interface HiresIn {
  price: number
  hires?: File
}

export interface BlogUpdateIn extends MediaUpdateIn {
  richtext: string
  paidText: string
  price: number
  isPromotion: boolean
  image?: File
}

export interface ComicUpdateIn extends MediaUpdateIn {
  price: number
  pages: string[]
  freePages: number
  image?: File
  newPages?: File[]
}

export interface ImageItem {
  key: string
  src: string
  file?: File
}

export interface PictureUpdateIn extends MediaUpdateIn {
  price: number
  isCommercial: boolean
  images: string[]
  newImages?: File[]
}

export interface ChatUpdateIn extends MediaUpdateIn {
  price: number
  endsOn?: Date
  saleEndsOn?: Date
}

export interface MediaReadIn {
  ulid: string
  mediaType: MediaType
  source: AnalyticsSource
}

export interface MediaWatchIn {
  ulid: string
  mediaType: MediaType
  seconds: number
  positions: number[]
}

export interface WatchLaterIn {
  videoUlid: string
  isWatchLater: boolean
}
