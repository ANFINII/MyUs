import { Page, expect, test } from '@playwright/test'
import { PASSWORD } from './env'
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

export const login = async (page: Page, username: string): Promise<void> => {
  await page.goto('/account/login')
  await page.getByPlaceholder(ui.account.login.username).fill(username)
  await page.getByPlaceholder(ui.account.form.password).fill(PASSWORD)
  await page.getByRole('button', { name: ui.status.login, exact: true }).click()
  await expect(page).toHaveURL(/\/setting\/profile$/)
}
