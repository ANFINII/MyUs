import { Advertise, AdvertisePriceParams } from 'types/internal/advertise'
import { Money } from 'types/internal/payment'
import { regionList } from 'utils/constants/address'
import { AdvertiseFormat, AdvertiseStatus, AdvertiseType } from 'utils/constants/enum'
import { datetimeLocal } from 'utils/functions/datetime'

const ADVERTISE_WEEKS_MIN = 1
export const ADVERTISE_WEEKS = [ADVERTISE_WEEKS_MIN, 2, 4]
export const ADVERTISE_LIMIT = 5
export const ADVERTISE_REGIONS = regionList.map((r) => r.value)
export const ADVERTISE_PRICE_PARAMS: AdvertisePriceParams = { weeks: ADVERTISE_WEEKS_MIN, format: AdvertiseFormat.Image, regions: ADVERTISE_REGIONS }
const ADVERTISE_VIDEO_MAX_SECONDS = 300
const ADVERTISE_CANCEL_DAYS = 3
const DAY_MS = 86400000

export const advertiseFormat = (duration: number): AdvertiseFormat => {
  if (duration <= 0) return AdvertiseFormat.Image
  return AdvertiseFormat.Video
}

export const isAdvertiseVideoLong = (duration: number): boolean => {
  return duration <= 0 || duration > ADVERTISE_VIDEO_MAX_SECONDS
}

export const isAdvertiseRunning = (advertise: Advertise): boolean => {
  if (advertise.status !== AdvertiseStatus.Active) return false
  if (!advertise.endsOn) return true
  return datetimeLocal(advertise.endsOn).slice(0, 10) >= datetimeLocal('day')
}

export const advertiseRefund = (advertise: Advertise): Money | null => {
  const { type, status, weeks, price, endsOn } = advertise
  if (type !== AdvertiseType.All || status !== AdvertiseStatus.Active || !endsOn || weeks === 0) return null
  const days = weeks * 7
  const start = new Date(endsOn).getTime() - (days - 1) * DAY_MS
  const today = new Date(datetimeLocal(new Date()).slice(0, 10)).getTime()
  const usedDays = Math.max(Math.floor((today - start) / DAY_MS) + 1, 1)
  if (usedDays > ADVERTISE_CANCEL_DAYS) return null
  return { amount: Math.floor((price.amount * (days - usedDays)) / days), currency: price.currency }
}
