import { SearchIn } from 'api/schema/common'
import { MoneyOut } from 'api/schema/payment'
import { AuthorOut } from 'api/schema/user'
import { AdFormat, AdGender, AdLogSource, AdLogType, AdStatus, AdType, AgeGroup, MediaType, Region } from 'utils/constants/enum'

export interface AdvertiseCreateIn {
  title: string
  url: string
  content: string
  type: AdType
  gender: AdGender
  weeks: number
  isPublished: boolean
  endsOn?: Date
  regions: Region[]
  ages: AgeGroup[]
  image?: File
  video?: File
}

export interface AdvertiseUpdateIn {
  title: string
  url: string
  content: string
  gender: AdGender
  isPublished: boolean
  endsOn?: Date
  regions: Region[]
  ages: AgeGroup[]
  image?: File
  video?: File
}

export interface AdvertiseCreateOut {
  ulid: string
}

export interface AdvertiseOut {
  ulid: string
  title: string
  url: string
  content: string
  image: string
  video: string
  type: AdType
  format: AdFormat
  gender: AdGender
  status: AdStatus
  price: MoneyOut
  weeks: number
  playAmount: number
  clickAmount: number
  impression: number
  viewCount: number
  isPublished: boolean
  endsOn?: Date
  createdAt: Date
  updatedAt: Date
  regions: Region[]
  ages: AgeGroup[]
  author: AuthorOut | null
}

export interface AdvertiseSearchIn extends SearchIn {
  type?: AdType
}

export interface AdvertiseListOut {
  total: number
  isAdvertise: boolean
  items: AdvertiseOut[]
}

export interface AdvertiseViewOut {
  viewCount: number
}

export interface AdvertiseLogIn {
  mediaType: MediaType
  mediaUlid: string
  type: AdLogType
  source: AdLogSource
}

export interface AdvertiseReportSourceOut {
  source: AdLogSource
  count: number
}

export interface AdvertiseReportMediaOut {
  mediaType: MediaType
  count: number
}

export interface AdvertiseReportOut {
  playCount: number
  chargedPlayCount: number
  clickCount: number
  chargedClickCount: number
  countedFrom: Date
  playCounts: number[]
  clickCounts: number[]
  sources: AdvertiseReportSourceOut[]
  medias: AdvertiseReportMediaOut[]
}

export interface AdvertisePriceIn {
  weeks: number
  format: AdFormat
  regions: Region[]
}

export interface AdvertisePriceOut {
  rate: number
  weekly: MoneyOut
  price: MoneyOut
}
