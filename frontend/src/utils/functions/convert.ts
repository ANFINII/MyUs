import { Locale } from 'utils/constants/enum'

const convertKeys = (value: unknown, convert: (key: string) => string, isOmitNull: boolean): unknown => {
  if (value === undefined && !isOmitNull) return null
  if (Array.isArray(value)) return value.map((v) => convertKeys(v, convert, isOmitNull))
  if (value === null || typeof value !== 'object' || value instanceof File || value instanceof Date) return value
  const entries = Object.entries(value).filter(([, v]) => !isOmitNull || v !== null)
  return Object.fromEntries(entries.map(([key, v]) => [convert(key), convertKeys(v, convert, isOmitNull)]))
}

const snakeCase = (s: string) => s.replace(/([A-Z])/g, '_$1').toLowerCase()
const camelCase = (s: string) => s.replace(/([-_][a-z])/gi, ($1) => $1.toUpperCase().replace('-', '').replace('_', ''))

export const camelSnake = (obj: object): unknown => convertKeys(obj, snakeCase, false)
export const snakeCamel = (obj: unknown): unknown => convertKeys(obj, camelCase, true)

export const toLocale = (locale?: string): Locale.Ja | Locale.En => (locale === Locale.En ? Locale.En : Locale.Ja)
