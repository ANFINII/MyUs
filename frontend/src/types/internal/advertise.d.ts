import { Money } from 'types/internal/payment'
import { AuthorOut } from 'types/internal/user'
import { AdFormat, AdStatus, AdType, Region } from 'utils/constants/enum'

export interface AdvertiseIn {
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

export interface Advertise {
  ulid: string
  title: string
  url: string
  content: string
  image: string
  video: string
  type: AdType
  format: AdFormat
  status: AdStatus
  price: Money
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

export interface AdvertiseList {
  total: number
  isAdvertise: boolean
  items: Advertise[]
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

export interface AdvertisePrice {
  rate: number
  weekly: Money
  price: Money
}
