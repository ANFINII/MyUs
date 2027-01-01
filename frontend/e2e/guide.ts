/// <reference types="node" />
import { execFileSync } from 'node:child_process'
import { randomInt } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { Page, expect, test } from '@playwright/test'
import { BACKEND_DIR, PASSWORD, UV, backendEnv } from './env'
import ja from '../src/lib/i18n/locales/ja/common.json' with { type: 'json' }

export const ui = ja

type GuideKey = keyof typeof ja.menu.guide.pages

export type Step = (labels: string[], text: string) => Promise<void>

export interface Skip {
  skip: string
}

const labelsOf = (text: string): string[] => Array.from(text.matchAll(/「([^「」]+)」/g), (match) => match[1] ?? '')

export const runGuide = async (key: GuideKey, steps: Record<string, Step | Skip>): Promise<void> => {
  const texts = (ja.menu.guide.pages[key] as { steps?: Record<string, string> }).steps ?? {}
  expect(Object.keys(steps), `ユーザーガイド ${key} の手順とテストの手順が違う`).toEqual(Object.keys(texts))

  for (const [name, text] of Object.entries(texts)) {
    const step = steps[name]!
    if ('skip' in step) {
      test.info().annotations.push({ type: '確かめていない手順', description: `${key} ${name}：${step.skip}` })
      continue
    }
    await test.step(`${key} ${name}：${text}`, () => step(labelsOf(text), text))
  }
}

export const runBackend = (code: string): string => execFileSync(UV, ['run', 'python', 'manage.py', 'shell', '--no-imports', '-c', code], { cwd: BACKEND_DIR, env: { ...process.env, ...backendEnv }, encoding: 'utf8', stdio: 'pipe' })

export const expireToken = (token: string): string => runBackend(`from tests.e2e.expire import main; main('${token}')`).trim().split('\n').at(-1) ?? ''

export const createUser = (prefix: string): { username: string; email: string } => {
  const username = `${prefix}${randomInt(1_000_000)}`
  runBackend(`from tests.e2e.user import main; main('${username}')`)
  return { username, email: `${username}@example.com` }
}

export const fixtureUser = (pk: number): { username: string; email: string } => {
  const users = JSON.parse(readFileSync(new URL('../../myus/fixtures/01-User.json', import.meta.url), 'utf8')) as { pk: number; fields: { username: string; email: string } }[]
  return users.find((user) => user.pk === pk)!.fields
}

export const freshIp = (page: Page): Promise<void> => page.setExtraHTTPHeaders({ 'X-Forwarded-For': `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}` })

export const submitLogin = async (page: Page, username: string, password: string): Promise<void> => {
  await freshIp(page)
  await page.goto('/account/login')
  await page.getByPlaceholder(ui.account.login.username, { exact: true }).fill(username)
  await page.getByPlaceholder(ui.account.form.password, { exact: true }).fill(password)
  await page.getByRole('button', { name: ui.status.login, exact: true }).click()
}

export const login = async (page: Page, username: string, password: string = PASSWORD): Promise<void> => {
  await submitLogin(page, username, password)
  await expect(page).toHaveURL(/\/setting\/profile$/)
}

export const openProfileMenu = async (page: Page, label: string): Promise<void> => {
  const avatar = page.locator('header nav > div').last()
  await avatar.click()
  await avatar.getByText(label, { exact: true }).click()
}

export const setPlan = (username: string, plan: string): void => {
  runBackend(`from tests.e2e.plan import set_plan; set_plan('${username}', '${plan}')`)
}

export const makeSeller = (username: string): void => {
  runBackend(`from tests.e2e.seller import main; main('${username}')`)
}
