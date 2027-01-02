import { Page, expect, test } from '@playwright/test'
import { createUser, login, ui } from './guide'

const { commerce, privacy, userpolicy } = ui.menu

const headings = (page: Page) => page.getByRole('main').getByRole('heading', { level: 2 })

test('特定商取引法に基づく表記が出て、事業者の情報は請求があったときに開示と書いてある', { tag: ['@LAW-01'] }, async ({ page }) => {
  await page.goto('/menu/commerce')
  await expect(headings(page).first()).toHaveText(commerce.seller.label)
  for (const item of ['販売事業者', '運営責任者', '所在地', '電話番号']) await expect(page.getByRole('main').getByRole('listitem').filter({ hasText: item })).toHaveCount(1)
  await expect(page.getByRole('main').getByText(commerce.seller.content, { exact: true })).toContainText('請求があった場合に遅滞なく開示')
})

test('利用規約は第1条から第15条まで出る', async ({ page }) => {
  await page.goto('/menu/userpolicy')
  await expect(headings(page)).toHaveText(Array.from({ length: 15 }, (_, i) => new RegExp(`^第${i + 1}条 `)))
})

test('プライバシーポリシーに、取得する情報・外部サービス・開示の請求が出る', { tag: ['@LAW-04'] }, async ({ page }) => {
  await page.goto('/menu/privacy')
  for (const section of [privacy.collect, privacy.external, privacy.request]) await expect(headings(page).filter({ hasText: section.title })).toHaveCount(1)
})

test('決済の画面から、3つのページを開ける', async ({ page }) => {
  await login(page, createUser('lawuser').username)
  for (const [path, title] of [
    ['/menu/userpolicy', userpolicy.title],
    ['/menu/privacy', privacy.title],
    ['/menu/commerce', commerce.title],
  ] as const) {
    await page.goto('/setting/payment')
    await page.getByRole('main').locator('footer').getByRole('link', { name: new RegExp(`${title}$`) }).click()
    await expect(page).toHaveURL(new RegExp(`${path}$`))
    await expect(headings(page).first()).toBeVisible()
  }
})
