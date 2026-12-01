import { AdFormat, Region } from 'utils/constants/enum'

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
