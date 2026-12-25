import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AdvertisePriceIn, AdvertisePriceOut } from 'api/schema/advertise'
import { PaymentAdvertiseCheckoutIn, PaymentAdvertiseShareChannelIn, PaymentAdvertiseShareChannelOut, PaymentAdvertiseShareOut, PaymentAdvertiseShareWorkOut, PaymentCancelOut, PaymentCheckoutOut, PaymentMembershipChannelIn, PaymentMembershipCheckoutIn, PaymentMembershipIn, PaymentMembershipJoinOut, PaymentMembershipOut, PaymentMethodIn, PaymentMethodOut, PaymentPlanOut, PaymentProductCheckoutIn, PaymentPurchaseOut, PaymentSaleOut, PaymentSellerOnboardIn, PaymentSellerOnboardOut, PaymentSellerOut, PaymentSellerPurchaseOut, PaymentSubscriptionCheckoutIn, PaymentSubscriptionIn, PaymentSubscriptionOut } from 'api/schema/payment'
import { apiPaymentAdCheckout, apiPaymentAdPrice, apiPaymentAdShareChannel, apiPaymentAdShares, apiPaymentAdShareWorks, apiPaymentMembership, apiPaymentMembershipCancel, apiPaymentMembershipCheckout, apiPaymentMembershipJoin, apiPaymentMethod, apiPaymentPlans, apiPaymentProductCheckout, apiPaymentPurchase, apiPaymentSeller, apiPaymentSellerOnboard, apiPaymentSellerPurchase, apiPaymentSellerSales, apiPaymentSubscription, apiPaymentSubscriptionCancel, apiPaymentSubscriptionCheckout } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getPaymentSubscription = async (): Promise<ApiOut<PaymentSubscriptionOut>> => {
  return await apiOut(apiClient('json').get(apiPaymentSubscription))
}

export const getPaymentPlans = async (): Promise<ApiOut<PaymentPlanOut[]>> => {
  return await apiOut(apiClient('json').get(apiPaymentPlans))
}

export const postPaymentSubscriptionCheckout = async (request: PaymentSubscriptionCheckoutIn): Promise<ApiOut<PaymentCheckoutOut>> => {
  return await apiOut(apiClient('json').post(apiPaymentSubscriptionCheckout, camelSnake(request)))
}

export const putPaymentSubscription = async (request: PaymentSubscriptionIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').put(apiPaymentSubscription, camelSnake(request)))
}

export const postPaymentMethod = async (request: PaymentMethodIn): Promise<ApiOut<PaymentMethodOut>> => {
  return await apiOut(apiClient('json').post(apiPaymentMethod, camelSnake(request)))
}

export const postPaymentSubscriptionCancel = async (): Promise<ApiOut<PaymentCancelOut>> => {
  return await apiOut(apiClient('json').post(apiPaymentSubscriptionCancel))
}

export const deletePaymentSubscriptionCancel = async (): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').delete(apiPaymentSubscriptionCancel))
}

export const postPaymentProductCheckout = async (request: PaymentProductCheckoutIn): Promise<ApiOut<PaymentCheckoutOut>> => {
  return await apiOut(apiClient('json').post(apiPaymentProductCheckout, camelSnake(request)))
}

export const getPaymentMembership = async (channelUlid: string): Promise<ApiOut<PaymentMembershipOut>> => {
  return await apiOut(apiClient('json').get(apiPaymentMembership, { params: { channel: channelUlid } }))
}

export const getPaymentMembershipJoins = async (): Promise<ApiOut<PaymentMembershipJoinOut[]>> => {
  return await apiOut(apiClient('json').get(apiPaymentMembershipJoin))
}

export const postPaymentMembership = async (request: PaymentMembershipIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiPaymentMembership, camelSnake(request)))
}

export const deletePaymentMembership = async (request: PaymentMembershipChannelIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').delete(apiPaymentMembership, { data: camelSnake(request) }))
}

export const postPaymentMembershipCheckout = async (request: PaymentMembershipCheckoutIn): Promise<ApiOut<PaymentCheckoutOut>> => {
  return await apiOut(apiClient('json').post(apiPaymentMembershipCheckout, camelSnake(request)))
}

export const postPaymentMembershipCancel = async (request: PaymentMembershipChannelIn): Promise<ApiOut<PaymentCancelOut>> => {
  return await apiOut(apiClient('json').post(apiPaymentMembershipCancel, camelSnake(request)))
}

export const getPaymentAdPrice = async (params: AdvertisePriceIn): Promise<ApiOut<AdvertisePriceOut>> => {
  return await apiOut(apiClient('json').get(apiPaymentAdPrice, { params }))
}

export const postPaymentAdCheckout = async (request: PaymentAdvertiseCheckoutIn): Promise<ApiOut<PaymentCheckoutOut>> => {
  return await apiOut(apiClient('json').post(apiPaymentAdCheckout, camelSnake(request)))
}

export const getPaymentAdShares = async (): Promise<ApiOut<PaymentAdvertiseShareOut[]>> => {
  return await apiOut(apiClient('json').get(apiPaymentAdShares))
}

export const getPaymentAdShareWorks = async (month: string): Promise<ApiOut<PaymentAdvertiseShareWorkOut[]>> => {
  return await apiOut(apiClient('json').get(apiPaymentAdShareWorks, { params: { month: `${month}-01` } }))
}

export const getPaymentAdShareChannel = async (channelUlid: string): Promise<ApiOut<PaymentAdvertiseShareChannelOut>> => {
  return await apiOut(apiClient('json').get(apiPaymentAdShareChannel, { params: { channel: channelUlid } }))
}

export const postPaymentAdShareChannel = async (request: PaymentAdvertiseShareChannelIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiPaymentAdShareChannel, camelSnake(request)))
}

export const getPaymentSeller = async (): Promise<ApiOut<PaymentSellerOut>> => {
  return await apiOut(apiClient('json').get(apiPaymentSeller))
}

export const postPaymentSellerOnboard = async (request: PaymentSellerOnboardIn): Promise<ApiOut<PaymentSellerOnboardOut>> => {
  return await apiOut(apiClient('json').post(apiPaymentSellerOnboard, camelSnake(request)))
}

export const getPaymentSellerSales = async (year: number): Promise<ApiOut<PaymentSaleOut[]>> => {
  return await apiOut(apiClient('json').get(apiPaymentSellerSales, { params: { year } }))
}

export const getPaymentPurchases = async (): Promise<ApiOut<PaymentPurchaseOut[]>> => {
  return await apiOut(apiClient('json').get(apiPaymentPurchase))
}

export const getPaymentSellerPurchases = async (): Promise<ApiOut<PaymentSellerPurchaseOut[]>> => {
  return await apiOut(apiClient('json').get(apiPaymentSellerPurchase))
}
