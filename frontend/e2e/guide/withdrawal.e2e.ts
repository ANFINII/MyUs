import { expect, test } from '@playwright/test'
import { APP_URL, PASSWORD } from '../env'
import { createUser, login, openProfileMenu, runGuide, submitLogin, ui } from '../guide'
import { waitMail } from '../mail'

test('退会', { tag: ['@ACC-40', '@ACC-41', '@ACC-45'] }, async ({ page }) => {
  const { username, email } = createUser('leave')
  await login(page, username)

  await runGuide('withdrawal', {
    s1: async ([withdrawal = '']) => {
      await openProfileMenu(page, withdrawal)
      await expect(page).toHaveURL(/\/account\/withdrawal$/)
    },
    s2: async ([next = '']) => {
      await expect(page.getByText(ui.account.withdrawal.warning)).toBeVisible()
      await page.getByRole('button', { name: next, exact: true }).click()
      await expect(page).toHaveURL(/\/account\/withdrawal\/confirm$/)
    },
    s3: async ([password = '', submit = '']) => {
      await expect(page.getByText(ui.account.withdrawal.confirm)).toBeVisible()
      await page.getByPlaceholder(password, { exact: true }).fill(PASSWORD)
      await page.getByRole('button', { name: submit, exact: true }).click()
      await expect(page).toHaveURL(/\/account\/login$/)
    },
  })

  await page.goto('/setting/profile')
  await expect(page.getByText(ui.status.loginRequired)).toBeVisible()
  await submitLogin(page, username, PASSWORD)
  await expect(page.getByText(ui.error.loginFailed)).toBeVisible()
  const mail = await waitMail(email, '【MyUs】退会しました')
  expect(mail.body).toContain('退会の手続きが完了しました')
  expect(mail.body).not.toContain(`href="${APP_URL}`)
})
