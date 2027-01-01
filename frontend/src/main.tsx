import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from '@tanstack/react-router'
import { applyFont } from 'lib/font'
import { router } from 'lib/router'
import { initSentry, sentryRootOptions } from 'lib/sentry'
import { reloadOnPreloadError, watchVersion } from 'lib/version'
import 'styles/reset.scss'
import 'styles/style.scss'
import 'styles/index.scss'
import 'styles/scrollbar.scss'

initSentry()
applyFont()
watchVersion()
reloadOnPreloadError()

const root = document.getElementById('root')

if (root) {
  createRoot(root, sentryRootOptions).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  )
}
