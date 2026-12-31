import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { EmailChangeIn, EmailChangeSendIn, EmailChangeVerifyOut, LoginIn, PasswordChangeIn, PasswordResetEmailIn, PasswordResetIn, PasswordResetVerifyOut, SignupEmailIn, SignupIn, SignupVerifyOut, WithdrawalIn } from 'api/schema/auth'
import {
  apiEmailChange,
  apiEmailChangeSend,
  apiEmailChangeVerify,
  apiLogin,
  apiLogout,
  apiPasswordChange,
  apiPasswordReset,
  apiPasswordResetEmail,
  apiPasswordResetVerify,
  apiSignup,
  apiSignupEmail,
  apiSignupVerify,
  apiWithdrawal,
} from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const postSignupEmail = async (request: SignupEmailIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiSignupEmail, request))
}

export const getSignupVerify = async (token: string): Promise<ApiOut<SignupVerifyOut>> => {
  return await apiOut(apiClient('json').get<SignupVerifyOut>(apiSignupVerify, { params: { token } }))
}

export const postSignup = async (request: SignupIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiSignup, camelSnake(request)))
}

export const postLogin = async (request: LoginIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiLogin, request))
}

export const postLogout = async (): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiLogout))
}

export const postEmailChangeSend = async (request: EmailChangeSendIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiEmailChangeSend, request))
}

export const getEmailChangeVerify = async (token: string): Promise<ApiOut<EmailChangeVerifyOut>> => {
  return await apiOut(apiClient('json').get(apiEmailChangeVerify, { params: { token } }))
}

export const postEmailChange = async (request: EmailChangeIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiEmailChange, request))
}

export const postPasswordChange = async (request: PasswordChangeIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiPasswordChange, camelSnake(request)))
}

export const postPasswordResetEmail = async (request: PasswordResetEmailIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiPasswordResetEmail, request))
}

export const getPasswordResetVerify = async (token: string): Promise<ApiOut<PasswordResetVerifyOut>> => {
  return await apiOut(apiClient('json').get(apiPasswordResetVerify, { params: { token } }))
}

export const postPasswordReset = async (request: PasswordResetIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiPasswordReset, camelSnake(request)))
}

export const postWithdrawal = async (request: WithdrawalIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').post(apiWithdrawal, request))
}
