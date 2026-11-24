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
  authorName: string
  image: string
  video: string
  read: number
  type: AdvertiseType
  period?: string
  publish: boolean
  created: Date
  updated: Date
}

export interface AdvertiseList {
  items: Advertise[]
  total: number
}

export interface AdvertiseSearchParams {
  search?: string
  limit?: number
  offset?: number
}
