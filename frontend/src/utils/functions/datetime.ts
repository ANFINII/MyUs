export const nowDate = (() => {
  const date = new Date()
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  return { year, month, day }
})()

export const birthdayDate = (year: number, month: number, day: number): Date => new Date(Date.UTC(year, month - 1, day))

export const birthdayParts = (date: Date): { year: number; month: number; day: number } => ({ year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() })

export const toDate = (value: Date | string = new Date()): Date => {
  return new Date(value)
}

export const daysBefore = (date: Date | string, days: number): Date => new Date(new Date(date).getTime() - days * 86400000)

export const daysUntil = (date: Date | string): number => Math.round((Date.parse(dateLocal(date)) - Date.parse(dateLocal())) / 86400000)

export const datetimeLocal = (datetime: Date | string): string => {
  const date = new Date(datetime)
  const offset = date.getTimezoneOffset() * 60 * 1000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

export const dateLocal = (datetime: Date | string = new Date()): string => {
  return datetimeLocal(datetime).slice(0, 10)
}

export const datetimeISO = (datetime: Date | string = new Date()): string => {
  return new Date(datetime).toISOString()
}

export const datetimeHour = (): Date => {
  const date = new Date()
  date.setMinutes(0, 0, 0)
  return date
}

export const formatTime = (seconds: number): string => {
  if (!isFinite(seconds)) return '00:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}
