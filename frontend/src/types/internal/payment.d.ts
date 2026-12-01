import { Currency, Locale } from 'utils/constants/enum'

export interface MoneyOut {
  amount: number
  currency: Currency
}

export interface ProductOut {
  ulid: string
  price: MoneyOut
}

export interface PaymentSubscriptionCheckoutIn {
  plan: string
  locale: Locale
}

export interface PaymentSubscriptionIn {
  plan: string
}

export interface PaymentMethodIn {
  locale: Locale
}

export interface PaymentSubscriptionOut {
  isCanceled: boolean
  isPastDue: boolean
  periodEndsAt: Date
}

export interface PaymentPlanOut {
  name: string
  price: MoneyOut
}

export interface PaymentCheckoutOut {
  url: string
}

export interface PaymentCancelOut {
  canceledAt: Date
  periodEndsAt: Date
}

export interface PaymentMethodOut {
  url: string
}

export interface PaymentProductCheckoutIn {
  productUlid: string
  locale: Locale
}

export interface PaymentMembershipIn {
  channelUlid: string
  price: number
}

export interface PaymentMembershipChannelIn {
  channelUlid: string
}

export interface PaymentMembershipCheckoutIn {
  channelUlid: string
  locale: Locale
}

export interface PaymentMembershipOut {
  price?: MoneyOut
  isClosed: boolean
  isMember: boolean
  isCanceled: boolean
  periodEndsAt?: Date
}

export interface PaymentAdvertiseCheckoutIn {
  advertiseUlid: string
  locale: Locale
}

export interface PaymentAdvertiseCancelIn {
  advertiseUlid: string
}

export interface PaymentAdvertiseCancelOut {
  refund: MoneyOut
}

export interface PaymentSellerOnboardIn {
  locale: Locale
}

export interface PaymentSellerOut {
  isAvailable: boolean
  isRegistered: boolean
  isEnabled: boolean
  currency: Currency
}

export interface PaymentSaleOut {
  entryType: 'Sale' | 'Refund'
  paymentType: 'Subscription' | 'OneTime'
  currency: Currency
  amount: number
  fee: number
  earning: number
  occurredAt: Date
}

export interface PaymentSellerOnboardOut {
  url: string
}

export interface Plan {
  name: string
  features: PlanFeature[]
}

export interface PlanFeature {
  key: 'individualAds' | 'hideGlobalAds' | 'videoAdsOff' | 'paidContent' | 'longHires' | 'playlist' | 'series' | 'aiChat' | 'basic' | 'mediaPost' | 'paidChat' | 'withAds' | 'videoUpload' | 'membership' | 'analytics'
  count?: number
  value?: string
  isDetailOnly?: boolean
}
