export const nowDate = (() => {
  const date = new Date()
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  return { year, month, day }
})()

export const selectDate = () => {
  const date = new Date()
  const currentYear = date.getFullYear()
  const baseYear = currentYear - 130

  const years = Array.from({ length: currentYear - baseYear + 1 }, (_, index) => {
    const year = baseYear + index
    return { label: year.toString(), value: year.toString() }
  })

  const months = Array.from({ length: 12 }, (_, index) => {
    const month = index + 1
    return { label: month.toString(), value: month.toString() }
  })

  const days = Array.from({ length: 31 }, (_, index) => {
    const day = index + 1
    return { label: day.toString(), value: day.toString() }
  })

  return { years, months, days }
}

export const datetimeLocal = (datetime: Date | string | 'day'): string => {
  const date = datetime === 'day' ? new Date() : new Date(datetime)
  const offset = date.getTimezoneOffset() * 60 * 1000
  const local = new Date(date.getTime() - offset).toISOString()
  return datetime === 'day' ? local.slice(0, 10) : local.slice(0, 16)
}

export const datetimeISO = (datetime: Date | string | 'hour' = new Date()): string => {
  const date = datetime === 'hour' ? new Date() : new Date(datetime)
  if (datetime === 'hour') date.setMinutes(0, 0, 0)
  return date.toISOString()
}

export const formatTime = (seconds: number): string => {
  if (!isFinite(seconds)) return '00:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}
