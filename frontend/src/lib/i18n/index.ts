import { initReactI18next } from 'react-i18next'
import { createInstance, i18n, ParseKeys } from 'i18next'
import en from './locales/en/common.json'
import ja from './locales/ja/common.json'

export const DEFAULT_LOCALE = 'ja'
const LOCALES = ['en']

export const getLocale = (path: string): string | undefined => {
  const first = path.split(/[/?#]/)[1] ?? ''
  return LOCALES.includes(first) ? first : undefined
}

export const applyLocale = (): void => {
  const { pathname, search, hash } = window.location
  if (getLocale(pathname) || /bot|crawler|spider/i.test(navigator.userAgent)) return
  if (navigator.languages.some((language) => language.startsWith(DEFAULT_LOCALE))) return
  window.history.replaceState(window.history.state, '', `/en${pathname === '/' ? '' : pathname}${search}${hash}`)
}

export const resources = {
  ja: { common: ja },
  en: { common: en },
}

export const createI18n = (locale: string): i18n => {
  const instance = createInstance()
  instance.use(initReactI18next).init({
    lng: locale,
    fallbackLng: DEFAULT_LOCALE,
    defaultNS: 'common',
    resources,
    interpolation: { escapeValue: false },
    returnEmptyString: true,
    initAsync: false,
  })
  return instance
}

export const isTranslationKey = (instance: i18n, content: string): content is ParseKeys => instance.exists(content)
