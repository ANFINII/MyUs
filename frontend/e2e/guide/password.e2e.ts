import { expect, test } from '@playwright/test'
import { PASSWORD } from '../env'
import { createUser, login, openProfileMenu, runGuide, ui } from '../guide'
import { linkOf, waitMail } from '../mail'

const NEW_PASSWORD = 'Zq7kRm2pXt9w'

test('パスワード変更', { tag: ['@ACC-46', '@SET-12'] }, async ({ page }) => {
  const { username, email } = createUser('pass')
  await login(page, username)

  await runGuide('password', {
    s1: async ([account = '', change = '']) => {
      await openProfileMenu(page, account)
      await expect(page).toHaveURL(/\/setting\/profile$/)
      await page.getByRole('main').getByRole('button', { name: change, exact: true }).click()
      await expect(page).toHaveURL(/\/setting\/password\/change$/)
    },
    s2: async ([old = '']) => {
      await page.getByPlaceholder(old, { exact: true }).fill(PASSWORD)
      await page.getByPlaceholder(ui.setting.password.new, { exact: true }).fill(NEW_PASSWORD)
      await page.getByPlaceholder(ui.setting.password.confirm, { exact: true }).fill(NEW_PASSWORD)
    },
    s3: async ([save = '']) => {
      const oldPassword = page.getByPlaceholder(ui.setting.password.old, { exact: true })
      await oldPassword.fill(`${PASSWORD}x`)
      await page.getByRole('button', { name: save, exact: true }).click()
      await expect(page.getByText(ui.error.currentPasswordWrong)).toBeVisible()
      await expect(page).toHaveURL(/\/setting\/password\/change$/)
      await oldPassword.fill(PASSWORD)
      await page.getByRole('button', { name: save, exact: true }).click()
      await expect(page).toHaveURL(/\/setting\/password\/change-done$/)
    },
  })

  const mail = await waitMail(email, '【MyUs】パスワードを変更しました')
  await page.goto(linkOf(mail, '/account/reset'))
  await expect(page).toHaveURL(/\/account\/reset$/)
})
