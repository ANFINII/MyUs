import { CommentType, Locale } from 'utils/constants/enum'
import { assertUnexpected } from './common'

const convertKeys = (value: unknown, convert: (key: string) => string): unknown => {
  if (Array.isArray(value)) return value.map((v) => convertKeys(v, convert))
  if (value === null || typeof value !== 'object' || value instanceof File) return value
  return Object.fromEntries(Object.entries(value).map(([key, v]) => [convert(key), convertKeys(v, convert)]))
}

const snakeCase = (s: string) => s.replace(/([A-Z])/g, '_$1').toLowerCase()
const camelCase = (s: string) => s.replace(/([-_][a-z])/gi, ($1) => $1.toUpperCase().replace('-', '').replace('_', ''))

export const camelSnake = (obj: object): unknown => convertKeys(obj, snakeCase)
export const snakeCamel = (obj: unknown): unknown => convertKeys(obj, camelCase)

export const commentTypeNameEnum = (typeName: string) => {
  switch (typeName) {
    case CommentType.Video:
      return CommentType.Video
    case CommentType.Audio:
      return CommentType.Audio
    case CommentType.Blog:
      return CommentType.Blog
    case CommentType.Comic:
      return CommentType.Comic
    case CommentType.Picture:
      return CommentType.Picture
    default:
      return assertUnexpected(typeName)
  }
}

export const toLocale = (locale?: string): Locale => (locale === Locale.En ? Locale.En : Locale.Ja)
