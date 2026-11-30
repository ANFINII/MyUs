import { plans } from 'utils/constants/plan'
import { toDate } from 'utils/functions/datetime'

export const getFullName = (lastName: string, firstName: string): string => {
  return lastName + ' ' + firstName
}

export const getAge = (year: number, month: number, day: number): number => {
  const birthDate = new Date(year, month - 1, day)
  const today = toDate()
  const DAYS_IN_YEAR = 365.2425
  const diffTime = today.getTime() - birthDate.getTime()
  const diffDays = diffTime / (1000 * 60 * 60 * 24)
  return Math.floor(diffDays / DAYS_IN_YEAR)
}

export const hasPlanFeature = (plan: string, key: string): boolean => {
  const name = plan === 'Ultimate' ? 'Premium' : plan
  return plans.some((p) => p.name === name && p.features.some((f) => f.key === key))
}
