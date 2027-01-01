import { expect, test } from '@playwright/test'
import { createUser, login, runGuide, ui } from '../guide'

test('マイページ設定', { tag: ['@SET-03'] }, async ({ page }) => {
  const bio = `UI テストの自己紹介 ${Date.now()}`
  await login(page, createUser('mypage').username)

  await runGuide('mypage', {
    s1: async ([mypage = '', edit = '']) => {
      const avatar = page.locator('header nav > div').last()
      await avatar.click()
      await avatar.getByText(mypage, { exact: true }).click()
      await expect(page).toHaveURL(/\/setting\/mypage$/)
      await expect(page.getByRole('heading', { name: ui.setting.mypage.title, exact: true })).toBeVisible()
      await page.getByRole('button', { name: edit, exact: true }).click()
      await expect(page).toHaveURL(/\/setting\/mypage\/edit$/)
    },
    s2: async () => {
      await page.locator('input[type="file"]').first().setInputFiles('public/image/guide/login_ja.jpg')
      await page.locator('input[name="email"]').fill('e2e@example.com')
      await page.locator('textarea[name="bio"]').fill(bio)
    },
    s3: async ([save = '']) => {
      await page.getByRole('button', { name: save, exact: true }).click()
      await expect(page).toHaveURL(/\/setting\/mypage$/)
      await expect(page.getByText(bio)).toBeVisible()
    },
    s4: async ([userpage = '']) => {
      await page.getByRole('button', { name: userpage, exact: true }).click()
      await expect(page).toHaveURL(/\/userpage\//)
      await expect(page.getByText(bio)).toBeVisible()
      await expect(page.getByRole('main').locator('figure img')).toHaveAttribute('src', /\/media\//)
    },
  })
})
