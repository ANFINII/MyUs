import { expect, test } from '@playwright/test'
import { PASSWORD } from './env'
import { createUser, fixtureUser, login, openProfileMenu, submitLogin, ui } from './guide'

const AVATAR = 'header img[class*="_account_"]'
let username = ''

test.beforeAll(() => {
  const user = createUser('login')
  username = user.username
})

test('ユーザー名でログインすると、右上にアバターが出る', { tag: ['@ACC-20'] }, async ({ page }) => {
  await page.goto('/account/login')
  await expect(page.locator(AVATAR)).toHaveCount(0)
  await login(page, fixtureUser(3).username)
  await expect(page.locator(AVATAR)).toBeVisible()
})

test('メールアドレスでログインできる', { tag: ['@ACC-21'] }, async ({ page }) => {
  await login(page, fixtureUser(3).email)
  await expect(page.locator(AVATAR)).toBeVisible()
})

test('間違ったパスワードでは、ログインできない', { tag: ['@ACC-22'] }, async ({ page }) => {
  await submitLogin(page, username, `${PASSWORD}x`)
  await expect(page.getByText(ui.error.loginFailed)).toBeVisible()
  await expect(page).toHaveURL(/\/account\/login$/)
})

test('ログアウトすると、ログインが要る画面に入れない', { tag: ['@ACC-24', '@ACC-27'] }, async ({ page }) => {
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
