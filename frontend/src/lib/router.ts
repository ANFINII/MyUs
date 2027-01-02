import { createRouter, LocationRewrite } from '@tanstack/react-router'
import { DEFAULT_LOCALE, getLocale } from 'lib/i18n'
import { queryClient } from 'lib/query/client'
import { routeTree } from 'lib/routes'
import { savePreviousLocation } from 'lib/source'
import { isOutdated } from 'lib/version'
import { Locale } from 'utils/constants/enum'
import { AppProvider } from 'components/provider/AppProvider'
import Custom404 from 'components/widgets/Status/Custom404'
import PageLoading from 'components/widgets/Status/Loading'
import RouteError from 'components/widgets/Status/RouteError'

const parseSearch = (search: string): Record<string, string> => Object.fromEntries(new URLSearchParams(search))

const stringifySearch = (search: Record<string, unknown>): string => {
  const params = new URLSearchParams()
  Object.entries(search).forEach(([key, value]) => {
    if (value === undefined || value === null) return
    if (Array.isArray(value)) value.forEach((v) => params.append(key, String(v)))
    else params.append(key, String(value))
  })
  const query = params.toString()
  return query ? `?${query}` : ''
}

const rewrite: LocationRewrite = {
  input: ({ url }) => {
    const locale = getLocale(url.pathname)
    if (!locale) return undefined
    url.pathname = url.pathname.slice(locale.length + 1) || '/'
    return url
  },
  output: ({ url }) => {
    const locale = getLocale(window.location.pathname)
    if (!locale) return undefined
    url.pathname = url.pathname === '/' ? `/${locale}` : `/${locale}${url.pathname}`
    return url
  },
}

const redirectLocale = (): void => {
  const { pathname, search, hash } = window.location
  if (getLocale(pathname) || /bot|crawler|spider/i.test(navigator.userAgent)) return
  if (navigator.languages.some((language) => language.startsWith(DEFAULT_LOCALE))) return
  window.history.replaceState(window.history.state, '', `/${Locale.En}${pathname === '/' ? '' : pathname}${search}${hash}`)
}

redirectLocale()

const PENDING_MS = 1000

export const router = createRouter({
  routeTree,
  parseSearch,
  stringifySearch,
  rewrite,
  context: { queryClient },
  InnerWrap: AppProvider,
  defaultPendingComponent: PageLoading,
  defaultPendingMs: PENDING_MS,
  defaultNotFoundComponent: Custom404,
  defaultErrorComponent: RouteError,
  defaultStaleReloadMode: 'blocking',
})

router.subscribe('onBeforeNavigate', ({ fromLocation, toLocation, pathChanged }) => {
  if (fromLocation === undefined) return
  router.options.defaultPendingMs = pathChanged ? PENDING_MS : Infinity
  savePreviousLocation(fromLocation.pathname, Boolean(new URLSearchParams(fromLocation.searchStr).get('search')))
  if (!pathChanged || !isOutdated()) return
  window.location.assign(toLocation.publicHref)
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
