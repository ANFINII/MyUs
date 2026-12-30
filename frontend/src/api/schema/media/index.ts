import { ChannelOut } from 'api/schema/channel'
import { SearchIn } from 'api/schema/common'
import { MediaDetailOut, MediaOut, MediaSeriesOut } from 'api/schema/media/common'
import { CommentOut } from 'api/schema/media/interaction/comment'
import { MessageOut } from 'api/schema/media/interaction/message'
import { ProductOut } from 'api/schema/payment'
import { AiBlogDesignKind, AiBlogDesignMood, AiBlogEditKind, AiBlogFormatKind, AiBlogWriteMode, AiProvider, EncodeStatus, SaleStatus, VideoType, LiveStatus, MediaType, RankingPeriod } from 'utils/constants/enum'

export interface VideoSearchIn extends SearchIn {
  type?: VideoType
}

export interface VideoCreateIn {
  channelUlid: string
  categoryUlid: string
  title: string
  content: string
  type: VideoType
  videoUpload: string
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  thumbnail?: File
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

export interface VideoUpdateIn {
  categoryUlid: string
  title: string
  content: string
  videoUpload: string
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  thumbnail?: File
}

export interface VideoUploadOut {
  token: string
  partSize: number
  partCount: number
}

export interface VideoUploadPartOut {
  urls: string[]
}

export interface VideoLiveOut {
  status: LiveStatus
  viewerCount: number
  startsAt: Date
}

export interface VideoOut extends MediaOut {
  type: VideoType
  thumbnail: string
  video: string
  convert: string
  encodeStatus: EncodeStatus
  live: VideoLiveOut | null
}

export type MediaMeOut = VideoOut | AudioOut | BlogOut | ComicOut | PictureOut | ChatOut

export interface MediaMeListOut {
  total: number
  items: MediaMeOut[]
}

export interface VideoListOut {
  total: number
  items: VideoOut[]
}

export interface VideoDetailOut extends MediaDetailOut {
  type: VideoType
  thumbnail: string
  video: string
  convert: string
  comments: CommentOut[]
}

export interface VideoDetailsOut {
  detail: VideoDetailOut
  list: VideoOut[]
  series: MediaSeriesOut<VideoOut>
}

export interface AudioCreateIn {
  channelUlid: string
  categoryUlid: string
  title: string
  content: string
  lyric: string
  price: number
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  thumbnail?: File
  audio?: File
  hires?: File
}

export interface AudioUpdateIn {
  categoryUlid: string
  title: string
  content: string
  lyric: string
  price: number
  saleStatus: SaleStatus
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  thumbnail?: File
  audio?: File
  hires?: File
}

export interface HiresListOut {
  ulids: string[]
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
  thumbnail: string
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
  thumbnail: string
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

export interface BlogCreateIn {
  channelUlid: string
  categoryUlid: string
  title: string
  content: string
  richtext: string
  paidText: string
  price: number
  isPromotion: boolean
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  thumbnail?: File
}

export interface BlogUpdateIn {
  categoryUlid: string
  title: string
  content: string
  richtext: string
  paidText: string
  price: number
  saleStatus: SaleStatus
  isPromotion: boolean
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  thumbnail?: File
}

export interface BlogOut extends MediaOut {
  richtext: string
  paidText: string
  thumbnail: string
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
  paidTextCount: number
  paidImageCount: number
  thumbnail: string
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

export interface BlogAiProofreadIn {
  html: string
  instruction: string
  provider?: AiProvider
}

export interface BlogAiEditOut {
  kind: AiBlogEditKind
  before: string
  after: string
  reason: string
}

export interface BlogAiProofreadOut {
  provider: AiProvider
  model: string
  edits: BlogAiEditOut[]
}

export interface BlogAiFormatIn {
  html: string
  kinds: AiBlogFormatKind[]
  isTextKeep: boolean
  instruction: string
  provider?: AiProvider
}

export interface BlogAiFormatOut {
  provider: AiProvider
  model: string
  html: string
  changes: string[]
}

export interface BlogAiDesignIn {
  html: string
  color: string
  mood: AiBlogDesignMood
  kinds: AiBlogDesignKind[]
  instruction: string
  provider?: AiProvider
}

export interface BlogAiDesignOut {
  provider: AiProvider
  model: string
  html: string
  changes: string[]
}

export interface BlogAiTitleIn {
  html: string
  provider?: AiProvider
}

export interface BlogAiTitleOut {
  provider: AiProvider
  model: string
  titles: string[]
  content: string
}

export interface BlogAiWriteIn {
  html: string
  context: string
  instruction: string
  provider?: AiProvider
}

export interface BlogAiWriteOut {
  provider: AiProvider
  model: string
  mode: AiBlogWriteMode
  html: string
}

export interface ComicCreateIn {
  channelUlid: string
  categoryUlid: string
  title: string
  content: string
  price: number
  freePages: number
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  thumbnail?: File
  pages?: File[]
}

export interface ComicUpdateIn {
  categoryUlid: string
  title: string
  content: string
  price: number
  saleStatus: SaleStatus
  freePages: number
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  pages: string[]
  thumbnail?: File
  newPages?: File[]
}

export interface ComicPageOut {
  path: string
  url: string
  thumbnail: string
}

export interface ComicOut extends MediaOut {
  thumbnail: string
  freePages: number
  pages: ComicPageOut[]
  product?: ProductOut
}

export interface ComicListOut {
  total: number
  items: ComicOut[]
}

export interface ComicDetailOut extends MediaDetailOut {
  thumbnail: string
  pageCount: number
  isPurchased: boolean
  pages: string[]
  pageThumbnails: string[]
  comments: CommentOut[]
  product?: ProductOut
}

export interface ComicDetailsOut {
  detail: ComicDetailOut
  list: ComicOut[]
  series: MediaSeriesOut<ComicOut>
}

export interface PictureCreateIn {
  channelUlid: string
  categoryUlid: string
  title: string
  content: string
  price: number
  isCommercial: boolean
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  thumbnail?: File
  images?: File[]
}

export interface PictureUpdateIn {
  categoryUlid: string
  title: string
  content: string
  price: number
  saleStatus: SaleStatus
  isCommercial: boolean
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  images: string[]
  thumbnail?: File
  newImages?: File[]
}

export interface PictureUrlOut {
  url: string
}

export interface PictureImageOut {
  path: string
  url: string
  thumbnail: string
  format: string
  width: number
  height: number
}

export interface PictureOut extends MediaOut {
  thumbnail: string
  isCommercial: boolean
  images: PictureImageOut[]
  product?: ProductOut
}

export interface PictureListOut {
  total: number
  items: PictureOut[]
}

export interface PictureDetailOut extends MediaDetailOut {
  thumbnail: string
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

export interface ChatCreateIn {
  channelUlid: string
  categoryUlid: string
  title: string
  content: string
  price: number
  endsOn?: Date
  saleEndsOn?: Date
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  thumbnail?: File
}

export interface ChatUpdateIn {
  categoryUlid: string
  title: string
  content: string
  price: number
  saleStatus: SaleStatus
  endsOn?: Date
  saleEndsOn?: Date
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  thumbnail?: File
}

export interface ChatOut extends MediaOut {
  thumbnail: string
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
  thumbnail: string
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

export interface HomeOut {
  videos: VideoOut[]
  audios: AudioOut[]
  blogs: BlogOut[]
  comics: ComicOut[]
  pictures: PictureOut[]
  chats: ChatOut[]
}

export interface RankingIn {
  period: RankingPeriod
  mediaType?: MediaType
}

export interface RankingOut {
  mediaType: MediaType
  ulid: string
  title: string
  thumbnail: string
  purchaseCount: number
  channel: ChannelOut
}
