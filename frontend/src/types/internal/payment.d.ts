import { Currency, Locale } from 'utils/constants/enum'

export interface Money {
  amount: number
  currency: Currency
}

export interface Product {
  ulid: string
  price: Money
}

export interface PaymentSubscriptionOut {
  isCanceled: boolean
  isPastDue: boolean
  periodEndsAt: Date
}

export interface PaymentPlanOut {
  name: string
  price: Money
}

export interface PaymentCheckoutIn {
  plan: string
  locale: Locale
}

export interface PaymentCheckoutOut {
  url: string
}

export interface PaymentProductCheckoutIn {
  productUlid: string
  locale: Locale
}

export interface PaymentAdvertiseCheckoutIn {
  advertiseUlid: string
  locale: Locale
}

export interface PaymentAdvertiseCancelIn {
  advertiseUlid: string
}

export interface PaymentAdvertiseCancelOut {
  refund: Money
}

export interface PaymentChangeIn {
  plan: string
}

export interface PaymentMethodIn {
  locale: Locale
}

export interface PaymentMethodOut {
  url: string
}

export interface PaymentSellerOut {
  isAvailable: boolean
  isRegistered: boolean
  isEnabled: boolean
  currency: Currency
}

export interface PaymentSellerOnboardIn {
  locale: Locale
}

export interface PaymentSellerOnboardOut {
  url: string
}

export interface PaymentCancelOut {
  canceledAt: Date
  periodEndsAt: Date
}

export interface Plan {
  name: string
  features: PlanFeature[]
}

export interface PlanFeature {
  key: 'individualAds' | 'hideGlobalAds' | 'videoAdsOff' | 'paidContent' | 'longHires' | 'playlist' | 'series' | 'aiChat' | 'basic' | 'mediaPost' | 'paidChat' | 'withAds' | 'videoUpload'
  count?: number
  value?: string
  isDetailOnly?: boolean
}
