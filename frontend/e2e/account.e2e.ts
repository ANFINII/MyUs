import { expect, test } from '@playwright/test'
import { PASSWORD } from './env'
import { createUser, login, openProfileMenu, submitLogin, ui } from './guide'

let username = ''
let email = ''

test.beforeAll(() => {
  const user = createUser('login')
  username = user.username
  email = user.email
})

test('ユーザー名でログインすると、右上にアバターが出る', { tag: ['@ACC-20'] }, async ({ page }) => {
  await login(page, username)
  await expect(page.locator('header [class*="_account_"]')).toBeVisible()
})

test('メールアドレスでログインできる', { tag: ['@ACC-21'] }, async ({ page }) => {
  await login(page, email)
  await expect(page.locator('header [class*="_account_"]')).toBeVisible()
})

test('間違ったパスワードでは、ログインできない', { tag: ['@ACC-22'] }, async ({ page }) => {
  await submitLogin(page, username, `${PASSWORD}x`)
  await expect(page.getByText(ui.error.loginFailed)).toBeVisible()
  await expect(page).toHaveURL(/\/account\/login$/)
})

test('ログアウトすると、ログインが要る画面に入れない', { tag: ['@ACC-24'] }, async ({ page }) => {
  await login(page, username)
  await page.goto('/setting/mypage')
  await page.goto('/setting/profile')
  await openProfileMenu(page, ui.profileMenu.logout)
  await expect(page).toHaveURL(/\/account\/login$/)

  await page.goBack()
  await expect(page).toHaveURL(/\/setting\/profile$/)
  await expect(page.getByText(ui.status.loginRequired)).toBeVisible()
  await page.goto('/setting/profile')
  await expect(page.getByText(ui.status.loginRequired)).toBeVisible()
  await page.getByRole('main').getByRole('button', { name: ui.status.login, exact: true }).click()
  await expect(page).toHaveURL(/\/account\/login$/)
})
