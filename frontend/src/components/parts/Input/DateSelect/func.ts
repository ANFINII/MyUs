import { PAST_YEARS, FUTURE_YEARS, PAST_INITIAL_AGE, MINUTE_STEP } from './index'
import type { DateMode, PartKey, Parts, Bounds } from './index'

export const pad = (n: number): string => String(n).padStart(2, '0')
export const range = (start: number, end: number, step: number = 1): number[] => Array.from({ length: Math.floor((end - start) / step) + 1 }, (_, i) => start + i * step)
const daysInMonth = (year: number, month: number): number => new Date(year, month, 0).getDate()
const floorMinute = (minute: number): number => Math.floor(minute / MINUTE_STEP) * MINUTE_STEP

export const toParts = (date: Date, isTime: boolean): Parts => ({
  year: date.getFullYear(),
  month: date.getMonth() + 1,
  day: date.getDate(),
  hour: isTime ? date.getHours() : 0,
  minute: isTime ? floorMinute(date.getMinutes()) : 0,
})

export const partsDate = (p: Parts): Date | undefined => (p.day > daysInMonth(p.year, p.month) ? undefined : new Date(p.year, p.month - 1, p.day, p.hour, p.minute))

export const fromValue = (value: Date, isTime: boolean): Date => {
  const date = new Date(value)
  return isTime ? date : new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
}

export const toValue = (date: Date, isTime: boolean): Date => (isTime ? date : new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())))

export const dateBounds = (mode: DateMode, isTime: boolean, maxDate?: Date): Bounds => {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const limit = maxDate && fromValue(maxDate, isTime)
  if (mode === 'past') return { min: new Date(now.getFullYear() - PAST_YEARS, 0, 1), max: isTime ? now : today }
  const step = MINUTE_STEP * 60000
  const max = new Date(now.getFullYear() + FUTURE_YEARS, 11, 31, 23, 60 - MINUTE_STEP)
  return { min: isTime ? new Date(Math.ceil(now.getTime() / step) * step) : today, max: limit && limit < max ? limit : max }
}

export const clampDate = (date: Date, bounds: Bounds): Date => {
  if (date < bounds.min) return new Date(bounds.min)
  if (date > bounds.max) return new Date(bounds.max)
  return date
}

export const initialDate = (mode: DateMode, isTime: boolean): Date => {
  const now = new Date()
  if (mode === 'past') return new Date(now.getFullYear() - PAST_INITIAL_AGE, 5, 15)
  if (!isTime) return new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 1)
}

export const isAllowed = (parts: Parts, key: PartKey, value: number, bounds: Bounds, isTime: boolean): boolean => {
  const p = { ...parts, [key]: value }
  const isYear = key === 'year'
  const isMonth = isYear || key === 'month'
  const isDay = isMonth || key === 'day'
  const lastMonth = isYear ? 12 : p.month
  const day = Math.min(p.day, daysInMonth(p.year, p.month))
  const low = new Date(p.year, isYear ? 0 : p.month - 1, isMonth ? 1 : day, isDay ? 0 : p.hour, key === 'minute' ? p.minute : 0)
  const high = new Date(p.year, lastMonth - 1, isMonth ? daysInMonth(p.year, lastMonth) : day, isDay ? 23 : p.hour, key === 'minute' ? p.minute : 59)
  const min = isTime ? bounds.min : new Date(bounds.min.getFullYear(), bounds.min.getMonth(), bounds.min.getDate())
  return high >= min && low <= bounds.max
}

export const clipArea = (el: HTMLElement): { top: number; bottom: number } => {
  let top = 0
  let bottom = window.innerHeight
  for (let parent = el.parentElement; parent; parent = parent.parentElement) {
    if (getComputedStyle(parent).overflowY === 'visible') continue
    const rect = parent.getBoundingClientRect()
    top = Math.max(top, rect.top)
    bottom = Math.min(bottom, rect.bottom)
  }
  return { top, bottom }
}
