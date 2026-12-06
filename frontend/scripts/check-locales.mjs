import { readFileSync } from 'node:fs'

const PLURAL = /_(zero|one|two|few|many|other)$/

const flatten = (obj, prefix = '') =>
  Object.entries(obj).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key
    return typeof value === 'object' && value !== null ? flatten(value, path) : [path]
  })

const load = (locale) => flatten(JSON.parse(readFileSync(`src/lib/i18n/locales/${locale}/common.json`, 'utf8')))
const base = (key) => key.replace(PLURAL, '')

const ja = load('ja')
const en = load('en')
const jaKeys = new Set(ja.map(base))
const enKeys = new Set(en.map(base))

const errors = [
  ...[...jaKeys].filter((key) => !enKeys.has(key)).map((key) => `en に無い: ${key}`),
  ...[...enKeys].filter((key) => !jaKeys.has(key)).map((key) => `ja に無い: ${key}`),
]

if (errors.length > 0) {
  console.error(errors.join('\n'))
  process.exit(1)
}
