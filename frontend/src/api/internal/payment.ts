import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AdvertisePriceOut, AdvertisePriceParams } from 'types/internal/advertise'
import { PaymentAdvertiseCancelIn, PaymentAdvertiseCancelOut, PaymentAdvertiseCheckoutIn, PaymentCancelOut, PaymentChangeIn, PaymentCheckoutIn, PaymentCheckoutOut, PaymentMembershipChannelIn, PaymentMembershipCheckoutIn, PaymentMembershipIn, PaymentMembershipOut, PaymentMethodIn, PaymentMethodOut, PaymentPlanOut, PaymentProductCheckoutIn, PaymentSellerOnboardIn, PaymentSellerOnboardOut, PaymentSellerOut, PaymentSaleOut, PaymentSubscriptionOut } from 'types/internal/payment'
import { apiPaymentAdvertiseCancel, apiPaymentAdvertisePrice, apiPaymentCancel, apiPaymentCancelRevoke, apiPaymentChange, apiPaymentCheckout, apiPaymentCheckoutAdvertise, apiPaymentCheckoutMembership, apiPaymentCheckoutProduct, apiPaymentMembership, apiPaymentMembershipCancel, apiPaymentMembershipDelete, apiPaymentMethod, apiPaymentPlans, apiPaymentSeller, apiPaymentSellerOnboard, apiPaymentSellerSales, apiPaymentSubscription } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getPaymentSubscription = async (): Promise<ApiOut<PaymentSubscriptionOut>> => {
  return await apiOut(apiClient('json').get(apiPaymentSubscription))
}

export const getPaymentPlans = async (): Promise<ApiOut<PaymentPlanOut[]>> => {
  return await apiOut(apiClient('json').get(apiPaymentPlans))
}

export const postPaymentCheckout = async (request: PaymentCheckoutIn): Promise<ApiOut<PaymentCheckoutOut>> => {
  return await apiOut(apiClient('json').post(apiPaymentCheckout, camelSnake(request)))
}

export const postPaymentProductCheckout = async (request: PaymentProductCheckoutIn): Promise<ApiOut<PaymentCheckoutOut>> => {
  return await apiOut(apiClient('json').post(apiPaymentCheckoutProduct, camelSnake(request)))
}

export const getPaymentAdvertisePrice = async (params: AdvertisePriceParams): Promise<ApiOut<AdvertisePriceOut>> => {
  return await apiOut(apiClient('json').get(apiPaymentAdvertisePrice, { params }))
}

export const postPaymentAdvertiseCheckout = async (request: PaymentAdvertiseCheckoutIn): Promise<ApiOut<PaymentCheckoutOut>> => {
  return await apiOut(apiClient('json').post(apiPaymentCheckoutAdvertise, camelSnake(request)))
}

export const postPaymentAdvertiseCancel = async (request: PaymentAdvertiseCancelIn): Promise<ApiOut<PaymentAdvertiseCancelOut>> => {
  return await apiOut(apiClient('json').post(apiPaymentAdvertiseCancel, camelSnake(request)))
}

export const postPaymentCancel = async (): Promise<ApiOut<PaymentCancelOut>> => {
  return await apiOut(apiClient('json').post(apiPaymentCancel))
}

export const postPaymentCancelRevoke = async (): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiPaymentCancelRevoke))
}

export const postPaymentChange = async (request: PaymentChangeIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiPaymentChange, camelSnake(request)))
}

export const postPaymentMethod = async (request: PaymentMethodIn): Promise<ApiOut<PaymentMethodOut>> => {
  return await apiOut(apiClient('json').post(apiPaymentMethod, camelSnake(request)))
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

export const getPaymentMembership = async (channelUlid: string): Promise<ApiOut<PaymentMembershipOut>> => {
  return await apiOut(apiClient('json').get(apiPaymentMembership, { params: camelSnake({ channelUlid }) }))
}

export const postPaymentMembership = async (request: PaymentMembershipIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiPaymentMembership, camelSnake(request)))
}

export const postPaymentMembershipDelete = async (request: PaymentMembershipChannelIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiPaymentMembershipDelete, camelSnake(request)))
}

export const postPaymentMembershipCheckout = async (request: PaymentMembershipCheckoutIn): Promise<ApiOut<PaymentCheckoutOut>> => {
  return await apiOut(apiClient('json').post(apiPaymentCheckoutMembership, camelSnake(request)))
}

export const postPaymentMembershipCancel = async (request: PaymentMembershipChannelIn): Promise<ApiOut<PaymentCancelOut>> => {
  return await apiOut(apiClient('json').post(apiPaymentMembershipCancel, camelSnake(request)))
}
