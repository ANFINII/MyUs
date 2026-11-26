import { Money } from 'types/internal/payment'
import { Author } from 'types/internal/user'
import { AdvertiseFormat, AdvertiseStatus, AdvertiseType, Region } from 'utils/constants/enum'

export interface AdvertiseIn {
  title: string
  url: string
  content: string
  isPublished: boolean
  type: AdvertiseType
  weeks: number
  regions: Region[]
  period?: string
  image?: File
  video?: File
}

export interface AdvertiseUpdateIn {
  title: string
  url: string
  content: string
  isPublished: boolean
  regions: Region[]
  period?: string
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
  read: number
  impression: number
  type: AdvertiseType
  status: AdvertiseStatus
  format: AdvertiseFormat
  weeks: number
  isPublished: boolean
  createdAt: Date
  updatedAt: Date
  regions: Region[]
  price: Money
  period?: string
  author: Author | null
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
  format: AdvertiseFormat
  regions: Region[]
}

export interface AdvertisePrice {
  rate: number
  weekly: Money
  price: Money
}
