import { MoneyOut } from 'types/internal/payment'
import { AuthorOut } from 'types/internal/user'
import { AdFormat, AdStatus, AdType, Region } from 'utils/constants/enum'

export interface AdvertiseCreateIn {
  title: string
  url: string
  content: string
  type: AdType
  weeks: number
  isPublished: boolean
  endsOn?: Date
  regions: Region[]
  image?: File
  video?: File
}

export interface AdvertiseUpdateIn {
  title: string
  url: string
  content: string
  isPublished: boolean
  endsOn?: Date
  regions: Region[]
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
  status: AdStatus
  price: MoneyOut
  weeks: number
  impression: number
  viewCount: number
  isPublished: boolean
  endsOn?: Date
  createdAt: Date
  updatedAt: Date
  regions: Region[]
  author: AuthorOut | null
}

export interface AdvertiseListOut {
  total: number
  isAdvertise: boolean
  items: AdvertiseOut[]
}

export interface AdvertiseViewOut {
  viewCount: number
}

export interface AdvertiseSearchParams {
  search?: string
  limit?: number
  offset?: number
}

export interface AdvertisePriceParams {
  weeks: number
  format: AdFormat
  regions: Region[]
}

export interface AdvertisePriceOut {
  rate: number
  weekly: MoneyOut
  price: MoneyOut
}
