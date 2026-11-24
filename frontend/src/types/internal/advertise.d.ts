import { Money } from 'types/internal/payment'
import { Author } from 'types/internal/user'
import { AdvertiseFormat, AdvertiseStatus, AdvertiseType, Region } from 'utils/constants/enum'

export interface AdvertiseIn {
  title: string
  url: string
  content: string
  publish: boolean
  type: AdvertiseType
  weeks: number
  categoryUlids: string[]
  regions: Region[]
  period?: string
  image?: File
  video?: File
}

export interface AdvertiseUpdateIn {
  title: string
  url: string
  content: string
  publish: boolean
  categoryUlids: string[]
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
  type: AdvertiseType
  status: AdvertiseStatus
  format: AdvertiseFormat
  weeks: number
  publish: boolean
  created: Date
  updated: Date
  categoryUlids: string[]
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
}

export interface AdvertisePrice {
  rate: number
  weekly: Money
  price: Money
}
