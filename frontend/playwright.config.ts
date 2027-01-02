/// <reference types="node" />
import { defineConfig } from '@playwright/test'
import { API_PORT, API_URL, APP_PORT, APP_URL, BACKEND_DIR, UV, backendEnv } from './e2e/env'

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  workers: 1,
  timeout: 60_000,
  outputDir: './e2e-results',
  reporter: [['list'], ['html', { outputFolder: './e2e-report', open: 'never' }]],
  use: {
    actionTimeout: 10_000,
    baseURL: APP_URL,
    channel: 'chrome',
    locale: 'ja-JP',
    timezoneId: 'Asia/Tokyo',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: `${UV} run python -m tests.e2e.setup && ${UV} run python manage.py runserver 127.0.0.1:${API_PORT} --noreload 2>&1 | tee e2e_files/server.log >&2`,
      cwd: BACKEND_DIR,
      env: backendEnv,
      url: `${API_URL}/api/media/home`,
      reuseExistingServer: false,
      timeout: 240_000,
    },
    {
      command: `pnpm exec vite --port ${APP_PORT} --strictPort --host 127.0.0.1 --bypass-lock`,
      env: { VITE_API_URL: API_URL, VITE_CACHE_DIR: 'node_modules/.vite-e2e' },
      url: APP_URL,
      reuseExistingServer: false,
    },
  ],
})
