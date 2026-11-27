import { Advertise, AdvertisePriceParams } from 'types/internal/advertise'
import { Money } from 'types/internal/payment'
import { regionList } from 'utils/constants/address'
import { AdsFormat, AdsStatus, AdsType } from 'utils/constants/enum'
import { dateLocal, toDate } from 'utils/functions/datetime'

const ADS_WEEKS_MIN = 1
export const ADS_WEEKS = [ADS_WEEKS_MIN, 2, 4]
export const ADS_LIMIT = 5
export const ADS_REGIONS = regionList.map((r) => r.value)
export const ADS_PRICE_PARAMS: AdvertisePriceParams = { weeks: ADS_WEEKS_MIN, format: AdsFormat.Image, regions: ADS_REGIONS }
const ADS_VIDEO_MAX_SECONDS = 300
const ADS_CANCEL_DAYS = 3
const DAY_MS = 86400000

export const advertiseFormat = (duration: number): AdsFormat => {
  if (duration <= 0) return AdsFormat.Image
  return AdsFormat.Video
}

export const isAdvertiseVideoLong = (duration: number): boolean => {
  return duration <= 0 || duration > ADS_VIDEO_MAX_SECONDS
}

export const isAdvertiseRunning = (advertise: Advertise): boolean => {
  if (advertise.status !== AdsStatus.Active) return false
  if (!advertise.endsOn) return true
  return dateLocal(advertise.endsOn) >= dateLocal()
}

export const advertiseRefund = (advertise: Advertise): Money | null => {
  const { type, status, weeks, price, endsOn } = advertise
  if (type !== AdsType.All || status !== AdsStatus.Active || !endsOn || weeks === 0) return null
  const days = weeks * 7
  const start = toDate(endsOn).getTime() - (days - 1) * DAY_MS
  const today = toDate(dateLocal()).getTime()
  const usedDays = Math.max(Math.floor((today - start) / DAY_MS) + 1, 1)
  if (usedDays > ADS_CANCEL_DAYS) return null
  return { amount: Math.floor((price.amount * (days - usedDays)) / days), currency: price.currency }
}
