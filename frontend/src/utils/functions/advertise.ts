import { AdvertisePriceIn, AdvertiseOut } from 'api/schema/advertise'
import { regionList } from 'utils/constants/address'
import { AdFormat, AdGender, AdStatus, AdType, AgeGroup } from 'utils/constants/enum'
import { dateLocal } from 'utils/functions/datetime'

const AD_WEEKS_MIN = 1
export const AD_WEEKS = [AD_WEEKS_MIN, 2, 4]
export const AD_LIMIT = 5
export const AD_REGIONS = regionList.map((r) => r.value)
export const AD_AGES = Object.values(AgeGroup)
export const AD_PRICE_PARAMS: AdvertisePriceIn = { weeks: AD_WEEKS_MIN, format: AdFormat.Image, regions: AD_REGIONS }
const AD_VIDEO_MAX_SECONDS = { [AdType.One]: 30, [AdType.All]: 300 }

export const AD_GENDER_KEYS = {
  [AdGender.All]: 'filter.all',
  [AdGender.Male]: 'gender.Male',
  [AdGender.Female]: 'gender.Female',
} as const

export const AD_AGE_KEYS = {
  [AgeGroup.Under18]: 'manage.analytics.ageType.under18',
  [AgeGroup.Age18]: 'manage.analytics.ageType.age18',
  [AgeGroup.Age25]: 'manage.analytics.ageType.age25',
  [AgeGroup.Age35]: 'manage.analytics.ageType.age35',
  [AgeGroup.Age45]: 'manage.analytics.ageType.age45',
  [AgeGroup.Over55]: 'manage.analytics.ageType.over55',
} as const

export const AD_FORMAT_KEYS = {
  [AdFormat.Image]: 'manage.advertise.formatImage',
  [AdFormat.Video]: 'manage.advertise.formatVideo',
} as const

export const AD_VIDEO_KEYS = {
  [AdType.One]: 'manage.advertise.videoOne',
  [AdType.All]: 'manage.advertise.videoAll',
} as const

export const adFormat = (duration: number): AdFormat => {
  if (duration <= 0) return AdFormat.Image
  return AdFormat.Video
}

export const isAdVideoLong = (type: AdType, duration: number): boolean => {
  return duration <= 0 || duration > AD_VIDEO_MAX_SECONDS[type]
}

export const adRest = (advertise: AdvertiseOut): number => {
  const { price, playAmount, clickAmount } = advertise
  return Math.max(price.amount - playAmount - clickAmount, 0)
}

export const isAdRunning = (advertise: AdvertiseOut): boolean => {
  if (advertise.status !== AdStatus.Active) return false
  if (advertise.type === AdType.All && advertise.format === AdFormat.Video) return adRest(advertise) > 0
  if (!advertise.endsOn) return true
  return dateLocal(advertise.endsOn) >= dateLocal()
}
