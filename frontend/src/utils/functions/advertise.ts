import { Advertise, AdvertisePriceParams } from 'types/internal/advertise'
import { regionList } from 'utils/constants/address'
import { AdvertiseFormat, AdvertiseStatus } from 'utils/constants/enum'
import { datetimeLocal } from 'utils/functions/datetime'

const ADVERTISE_WEEKS_MIN = 1
export const ADVERTISE_WEEKS = [ADVERTISE_WEEKS_MIN, 2, 4]
export const ADVERTISE_LIMIT = 5
export const ADVERTISE_REGIONS = regionList.map((r) => r.value)
export const ADVERTISE_PRICE_PARAMS: AdvertisePriceParams = { weeks: ADVERTISE_WEEKS_MIN, format: AdvertiseFormat.Image, regions: ADVERTISE_REGIONS }
const ADVERTISE_VIDEO_MAX_SECONDS = 300

export const advertiseFormat = (duration: number): AdvertiseFormat => {
  if (duration <= 0) return AdvertiseFormat.Image
  return AdvertiseFormat.Video
}

export const isAdvertiseVideoLong = (duration: number): boolean => {
  return duration <= 0 || duration > ADVERTISE_VIDEO_MAX_SECONDS
}

export const isAdvertiseRunning = (advertise: Advertise): boolean => {
  if (advertise.status === AdvertiseStatus.Pending) return false
  if (!advertise.period) return true
  return advertise.period >= datetimeLocal(new Date()).slice(0, 10)
}
