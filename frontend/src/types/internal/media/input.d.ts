import { AnalyticsSource, MediaType } from 'utils/constants/enum'

export interface MediaCreateIn {
  channelUlid: string
  categoryUlid: string
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  title: string
  content: string
}

export interface VideoCreateIn extends MediaCreateIn {
  isAdShown: boolean
  image?: File
  videoUpload: string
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

export interface UploadPartIn {
  partNumber: number
  etag: string
}

export interface VideoUploadCompleteIn {
  token: string
  parts: UploadPartIn[]
}

export interface AudioCreateIn extends MediaCreateIn {
  lyric: string
  image?: File
  audio?: File
}

export interface BlogCreateIn extends MediaCreateIn {
  richtext: string
  paidText: string
  price: number
  isPromotion: boolean
  image?: File
}

export interface ComicCreateIn extends MediaCreateIn {
  image?: File
  pages?: File[]
}

export interface PictureCreateIn extends MediaCreateIn {
  images?: File[]
}

export interface ChatCreateIn extends MediaCreateIn {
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

export interface MediaViewIn {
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
