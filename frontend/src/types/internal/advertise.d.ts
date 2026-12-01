import { AdFormat, Region } from 'utils/constants/enum'

export interface AdvertisePriceParams {
  weeks: number
  format: AdFormat
  regions: Region[]
}
