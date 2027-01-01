import { expect, test } from '@playwright/test'
import { PASSWORD } from '../env'
import { createUser, freshIp, login, runGuide, submitLogin, ui } from '../guide'
import { linkOf, waitMail } from '../mail'

const NEW_PASSWORD = 'e2eChanged9Qx'
const RESET_SUBJECT = '【MyUs】パスワードを再設定しましょう'

test('ログインとパスワード', { tag: ['@ACC-30', '@ACC-32', '@ACC-33', '@ACC-34'] }, async ({ page }) => {
  const { username, email } = createUser('reset')
  let link = ''
  await freshIp(page)
  await page.goto('/account/login')

  await runGuide('login', {
    s1: async ([username = '', password = '', login = '']) => {
      await page.getByPlaceholder(username, { exact: true }).fill('xiaoyan')
      await page.getByPlaceholder(password, { exact: true }).fill(PASSWORD)
      await page.getByRole('button', { name: login, exact: true }).click()
      await expect(page).toHaveURL(/\/setting\/profile$/)
    },
    s2: async ([reset = '']) => {
      await page.goto('/account/login')
      await page.getByRole('main').getByText(reset, { exact: true }).click()
      await expect(page).toHaveURL(/\/account\/reset$/)
    },
    s3: async ([address = '', send = '']) => {
      await expect(page.getByRole('button', { name: send, exact: true })).toBeVisible()
      await page.getByPlaceholder(address, { exact: true }).fill(email)
      await page.getByRole('button', { name: send, exact: true }).click()
      await expect(page.getByText(ui.account.form.mailSent)).toBeVisible()
      link = linkOf(await waitMail(email, RESET_SUBJECT), '/account/reset/confirm')
      await page.goto(link)
    },
    s4: async ([reset = '']) => {
      await page.getByPlaceholder(ui.account.form.passwordNew).fill(NEW_PASSWORD)
      await page.getByPlaceholder(ui.account.form.passwordConfirm).fill(NEW_PASSWORD)
      await page.getByRole('button', { name: reset, exact: true }).click()
      await expect(page).toHaveURL(/\/account\/reset\/done$/)
      await expect(page.getByText(ui.account.reset.done)).toBeVisible()
    },
  })

  await waitMail(email, '【MyUs】パスワードを変更しました')
  await submitLogin(page, username, PASSWORD)
  await expect(page.getByText(ui.error.loginFailed)).toBeVisible()
  await login(page, username, NEW_PASSWORD)
  await page.goto(link)
  await expect(page).toHaveURL(/\/account\/login$/)
})
