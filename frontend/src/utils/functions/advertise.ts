import { AdvertisePriceIn, AdvertiseOut } from 'api/schema/advertise'
import { MoneyOut } from 'api/schema/payment'
import { regionList } from 'utils/constants/address'
import { AdFormat, AdStatus, AdType } from 'utils/constants/enum'
import { dateLocal, toDate } from 'utils/functions/datetime'

const AD_WEEKS_MIN = 1
export const AD_WEEKS = [AD_WEEKS_MIN, 2, 4]
export const AD_LIMIT = 5
export const AD_REGIONS = regionList.map((r) => r.value)
export const AD_PRICE_PARAMS: AdvertisePriceIn = { weeks: AD_WEEKS_MIN, format: AdFormat.Image, regions: AD_REGIONS }
const AD_VIDEO_MAX_SECONDS = 300
const AD_CANCEL_DAYS = 3
const DAY_MS = 86400000

export const adFormat = (duration: number): AdFormat => {
  if (duration <= 0) return AdFormat.Image
  return AdFormat.Video
}

export const isAdVideoLong = (duration: number): boolean => {
  return duration <= 0 || duration > AD_VIDEO_MAX_SECONDS
}

const adRest = (advertise: AdvertiseOut): number => {
  const { price, playAmount, clickAmount } = advertise
  return Math.max(price.amount - playAmount - clickAmount, 0)
}

export const isAdRunning = (advertise: AdvertiseOut): boolean => {
  if (advertise.status !== AdStatus.Active) return false
  if (advertise.type === AdType.All && advertise.format === AdFormat.Video) return adRest(advertise) > 0
  if (!advertise.endsOn) return true
  return dateLocal(advertise.endsOn) >= dateLocal()
}

export const adRefund = (advertise: AdvertiseOut): MoneyOut | null => {
  const { type, status, price, weeks, endsOn } = advertise
  if (type !== AdType.All || status !== AdStatus.Active || !endsOn || weeks === 0) return null
  const days = weeks * 7
  const start = toDate(endsOn).getTime() - (days - 1) * DAY_MS
  const today = toDate(dateLocal()).getTime()
  const usedDays = Math.max(Math.floor((today - start) / DAY_MS) + 1, 1)
  if (usedDays > AD_CANCEL_DAYS) return null
  const amount = Math.min(Math.floor((price.amount * (days - usedDays)) / days), adRest(advertise))
  if (amount <= 0) return null
  return { amount, currency: price.currency }
}
