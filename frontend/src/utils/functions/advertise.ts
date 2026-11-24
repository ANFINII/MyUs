import { Advertise, AdvertisePriceParams } from 'types/internal/advertise'
import { AdvertiseFormat, AdvertiseStatus, AdvertiseType } from 'utils/constants/enum'
import { datetimeLocal } from 'utils/functions/datetime'

const ADVERTISE_WEEKS_MIN = 1
export const ADVERTISE_WEEKS = [ADVERTISE_WEEKS_MIN, 2, 4]
export const ADVERTISE_LIMIT = 5
export const ADVERTISE_PRICE_PARAMS: AdvertisePriceParams = { weeks: ADVERTISE_WEEKS_MIN, format: AdvertiseFormat.Image }
const ADVERTISE_SHORT_SECONDS = 15
const ADVERTISE_LONG_SECONDS = 30
const ADVERTISE_ONE_VIDEO_MAX_SECONDS = 30
const ADVERTISE_ALL_VIDEO_MAX_SECONDS = 300

export const advertiseFormat = (duration: number): AdvertiseFormat => {
  if (duration <= 0) return AdvertiseFormat.Image
  if (duration <= ADVERTISE_SHORT_SECONDS) return AdvertiseFormat.Short
  if (duration <= ADVERTISE_LONG_SECONDS) return AdvertiseFormat.Long
  return AdvertiseFormat.Extended
}

export const isAdvertiseVideoLong = (duration: number, type: AdvertiseType): boolean => {
  const maxSeconds = type === AdvertiseType.All ? ADVERTISE_ALL_VIDEO_MAX_SECONDS : ADVERTISE_ONE_VIDEO_MAX_SECONDS
  return duration <= 0 || duration > maxSeconds
}

export const isAdvertiseRunning = (advertise: Advertise): boolean => {
  if (advertise.status === AdvertiseStatus.Pending) return false
  if (!advertise.period) return true
  return advertise.period >= datetimeLocal(new Date()).slice(0, 10)
}
