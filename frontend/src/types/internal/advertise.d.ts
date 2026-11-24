import { Author } from 'types/internal/user'
import { AdvertiseType } from 'utils/constants/enum'

export interface AdvertiseIn {
  title: string
  url: string
  content: string
  publish: boolean
  period: string
  image?: File
  video?: File
}

export interface AdvertiseUpdateIn {
  title: string
  url: string
  content: string
  publish: boolean
  period: string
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
  period?: string
  publish: boolean
  created: Date
  updated: Date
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
