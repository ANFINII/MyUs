import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from '@tanstack/react-router'
import { router } from 'lib/router'
import { reloadOnPreloadError, watchVersion } from 'lib/version'
import 'styles/reset.scss'
import 'styles/style.scss'
import 'styles/index.scss'
import 'styles/scrollbar.scss'

watchVersion()
reloadOnPreloadError()

const root = document.getElementById('root')

if (root) {
  createRoot(root).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  )
}
