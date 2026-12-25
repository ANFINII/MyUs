import { ChannelOut } from 'api/schema/channel'
import { AdShareStatus, Currency, Locale, MediaType, ProductStatus } from 'utils/constants/enum'

export interface MoneyOut {
  amount: number
  currency: Currency
}

export interface ProductOut {
  ulid: string
  status: ProductStatus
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
  description: string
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
  description: string
  memberCount: number
  banner: string
  isClosed: boolean
  isMember: boolean
  isCanceled: boolean
  periodEndsAt?: Date
}

export interface PaymentMembershipJoinOut {
  channel: ChannelOut
  price: MoneyOut
  startedAt: Date
  periodEndsAt: Date
  isCanceled: boolean
}

export interface PaymentAdvertiseCheckoutIn {
  advertiseUlid: string
  locale: Locale
}

export interface PaymentAdvertiseShareOut {
  month: string
  amount: number
  transferAmount: number
  isEstimated: boolean
  transferredAt?: Date
}

export interface PaymentAdvertiseShareWorkOut {
  mediaType: MediaType
  ulid: string
  title: string
  playCount: number
  clickCount: number
  amount: number
  channel: ChannelOut
}

export interface PaymentAdvertiseShareChannelIn {
  channelUlid: string
}

export interface PaymentAdvertiseShareChannelOut {
  subscriberCount: number
  viewCount: number
  canEnable: boolean
  status: AdShareStatus
  startedAt?: Date
}

export interface PaymentSellerOnboardIn {
  locale: Locale
}

export interface PaymentSellerOut {
  currency: Currency
  isAvailable: boolean
  canRegister: boolean
  isRegistered: boolean
  isEnabled: boolean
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

export interface PaymentPurchaseOut {
  mediaType: MediaType
  ulid: string
  title: string
  thumbnail: string
  currency: Currency
  amount: number
  expiresAt?: Date
  createdAt: Date
  channel: ChannelOut
}

export interface PaymentSellerPurchaseOut {
  mediaType: MediaType
  ulid: string
  title: string
  thumbnail: string
  currency: Currency
  amount: number
  fee: number
  earning: number
  createdAt: Date
  channel: ChannelOut
}

export interface PaymentSellerOnboardOut {
  url: string
}
