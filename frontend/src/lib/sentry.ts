import { RootOptions } from 'react-dom/client'
import * as Sentry from '@sentry/react'
import { APP_VERSION, SENTRY_DSN } from 'lib/config'
import { isApiError } from 'lib/error'

const isSentry = import.meta.env.PROD && SENTRY_DSN !== ''

export const initSentry = (): void => {
  if (!isSentry) return
  Sentry.init({
    dsn: SENTRY_DSN,
    environment: 'prod',
    release: APP_VERSION,
    dataCollection: { userInfo: false },
    beforeSend: (event, hint) => (isApiError(hint.originalException) ? null : event),
  })
}

export const sentryRootOptions: RootOptions = isSentry
  ? {
      onCaughtError: Sentry.reactErrorHandler(),
      onUncaughtError: Sentry.reactErrorHandler(),
      onRecoverableError: Sentry.reactErrorHandler(),
    }
  : {}
