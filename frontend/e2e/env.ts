/// <reference types="node" />
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'

const LOCAL_UV = `${homedir()}/.local/bin/uv`

export const UV = existsSync(LOCAL_UV) ? LOCAL_UV : 'uv'

export const APP_PORT = 3100
export const API_PORT = 8100
export const APP_URL = `http://127.0.0.1:${APP_PORT}`
export const API_URL = `http://127.0.0.1:${API_PORT}`
export const BACKEND_DIR = fileURLToPath(new URL('../../myus', import.meta.url))
export const MAIL_DIR = `${BACKEND_DIR}/e2e_files/mail`
export const SERVER_LOG = `${BACKEND_DIR}/e2e_files/server.log`
export const MEDIA_DIR = `${BACKEND_DIR}/e2e_files/media`
export const PASSWORD = 'e2e-Passw0rd!'

export const backendEnv = {
  DJANGO_SETTINGS_MODULE: 'config.settings.e2e',
  MYSQL_DATABASE: 'myus_e2e',
  MYSQL_HOST: '127.0.0.1',
  MYSQL_PORT: '3306',
  DOMAIN_URL: API_URL,
  FRONTEND_URL: APP_URL,
  CSRF_TRUSTED_ORIGINS: APP_URL,
  CORS_ALLOWED_ORIGINS: APP_URL,
  AWS_ACCESS_KEY_ID: 'e2e',
  AWS_SECRET_ACCESS_KEY: 'e2e',
}
