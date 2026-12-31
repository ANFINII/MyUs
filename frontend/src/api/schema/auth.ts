import { Country, GenderType, Locale } from 'utils/constants/enum'

export interface LoginIn {
  username: string
  password: string
}

export interface SignupEmailIn {
  email: string
  locale: Locale
}

export interface SignupIn {
  token: string
  email: string
  username: string
  nickname: string
  lastName: string
  firstName: string
  password1: string
  password2: string
  year: number
  month: number
  day: number
  gender: GenderType
  country: Country
}

export interface SignupVerifyOut {
  email: string
}

export interface EmailChangeSendIn {
  email: string
  password: string
  locale: Locale
}

export interface EmailChangeVerifyOut {
  email: string
}

export interface EmailChangeIn {
  token: string
}

export interface PasswordChangeIn {
  oldPassword: string
  password1: string
  password2: string
}

export interface PasswordResetEmailIn {
  email: string
  locale: Locale
}

export interface PasswordResetIn {
  token: string
  password1: string
  password2: string
}

export interface PasswordResetVerifyOut {
  email: string
}

export interface WithdrawalIn {
  password: string
}
