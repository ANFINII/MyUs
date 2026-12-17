import { useTranslation } from 'react-i18next'

const MINUTE_MS = 60 * 1000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS
const MONTH_DAYS = 30

interface OutProps {
  formatDatetime: (datetime: Date) => string
  formatTime: (datetime: Date) => string
  formatNumericDate: (datetime: Date) => string
  formatDate: (datetime: Date) => string
  formatTimeAgo: (datetime: Date) => string
}

export function useDatetime(): OutProps {
  const { t, i18n } = useTranslation()

  const locale = i18n.language

  const formatDatetime = (datetime: Date): string => {
    return new Date(datetime).toLocaleString(locale, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
  }

  const formatTime = (datetime: Date): string => {
    return new Date(datetime).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false })
  }

  const formatNumericDate = (datetime: Date): string => {
    return new Date(datetime).toLocaleDateString(locale, { year: 'numeric', month: '2-digit', day: '2-digit' })
  }

  const formatDate = (datetime: Date): string => {
    const date = new Date(datetime)
    const today = new Date()
    if (date.toDateString() === today.toDateString()) return t('datetime.today')
    return date.toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' })
  }

  const formatTimeAgo = (datetime: Date): string => {
    const now = new Date()
    const date = new Date(datetime)
    const elapsed = now.getTime() - date.getTime()
    if (elapsed < MINUTE_MS) return t('datetime.now')
    if (elapsed < HOUR_MS) return t('datetime.ago', { time: t('datetime.minute', { count: Math.floor(elapsed / MINUTE_MS) }) })
    if (elapsed < DAY_MS) return t('datetime.ago', { time: t('datetime.hour', { count: Math.floor(elapsed / HOUR_MS) }) })
    if (elapsed < MONTH_DAYS * DAY_MS) return t('datetime.ago', { time: t('datetime.day', { count: Math.floor(elapsed / DAY_MS) }) })
    const diff = Math.max((now.getFullYear() - date.getFullYear()) * 12 + (now.getMonth() - date.getMonth()), 1)
    const year = Math.floor(diff / 12)
    const month = diff % 12
    const yearText = year > 0 ? t('datetime.year', { count: year }) : ''
    const monthText = month > 0 ? t('datetime.month', { count: month }) : ''
    const time = [yearText, monthText].filter(Boolean).join(t('datetime.separator'))
    return t('datetime.ago', { time })
  }

  return { formatDatetime, formatTime, formatNumericDate, formatDate, formatTimeAgo }
}
