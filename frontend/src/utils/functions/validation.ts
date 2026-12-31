export const isEmpty = (value: unknown): boolean => {
  if (typeof value === 'string') return !value.trim()
  return !value
}

export const parseUrl = (value: string, base?: string): URL | undefined => {
  try {
    return new URL(value, base)
  } catch {
    return undefined
  }
}

export const isHttpsUrl = (value: string): boolean => parseUrl(value)?.protocol === 'https:'
