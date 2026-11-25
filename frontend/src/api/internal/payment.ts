import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { AdvertisePrice, AdvertisePriceParams } from 'types/internal/advertise'
import { PaymentAdvertiseCancelIn, PaymentAdvertiseCancelOut, PaymentAdvertiseCheckoutIn, PaymentCancelOut, PaymentChangeIn, PaymentCheckoutIn, PaymentCheckoutOut, PaymentMethodIn, PaymentMethodOut, PaymentPlanOut, PaymentProductCheckoutIn, PaymentSellerOnboardIn, PaymentSellerOnboardOut, PaymentSellerOut, PaymentSubscriptionOut } from 'types/internal/payment'
import { apiPaymentAdvertiseCancel, apiPaymentAdvertisePrice, apiPaymentCancel, apiPaymentCancelRevoke, apiPaymentChange, apiPaymentCheckout, apiPaymentCheckoutAdvertise, apiPaymentCheckoutProduct, apiPaymentMethod, apiPaymentPlans, apiPaymentSeller, apiPaymentSellerOnboard, apiPaymentSubscription } from 'api/uri'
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

export const getPaymentAdvertisePrice = async (params: AdvertisePriceParams): Promise<ApiOut<AdvertisePrice>> => {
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
