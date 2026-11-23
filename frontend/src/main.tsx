import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from '@tanstack/react-router'
import { loadGtm } from 'lib/gtm'
import { router } from 'lib/router'
import { reloadOnPreloadError, watchVersion } from 'lib/version'
import 'styles/global/reset.scss'
import 'styles/global/style.scss'
import 'styles/global/index.scss'
import 'styles/global/main_other.scss'
import 'styles/internal/userpolicy.scss'
import 'styles/internal/registration.scss'

watchVersion()
reloadOnPreloadError()
loadGtm()

const root = document.getElementById('root')

if (root) {
  createRoot(root).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  )
}
