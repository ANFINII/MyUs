/// <reference types="node" />
import { readFileSync, readdirSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { APP_URL, MAIL_DIR, PASSWORD } from '../env'
import { runGuide, ui } from '../guide'

const EMAIL_USER = 'keima'

const resetLink = (): string => {
  const mail = readdirSync(MAIL_DIR).map((file) => readFileSync(`${MAIL_DIR}/${file}`, 'utf8')).join('\n')
  const decoded = mail.replace(/=\r?\n/g, '').replace(/=3D/g, '=')
  return decoded.match(new RegExp(`${APP_URL}[^\\s"<]*/account/reset/confirm\\?token=[^\\s"<]+`))?.[0] ?? ''
}

test('ログインとパスワード', async ({ page }) => {
  const fixture = JSON.parse(readFileSync(new URL('../../../myus/fixtures/01-User.json', import.meta.url), 'utf8')) as { fields: { username: string; email: string } }[]
  const email = fixture.find((user) => user.fields.username === EMAIL_USER)!.fields.email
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
      await expect.poll(() => { try { return resetLink() } catch { return '' } }).not.toBe('')
      await page.goto(resetLink())
    },
    s4: async ([reset = '']) => {
      await page.getByPlaceholder(ui.account.form.passwordNew).fill('e2e-Changed-Passw0rd!')
      await page.getByPlaceholder(ui.account.form.passwordConfirm).fill('e2e-Changed-Passw0rd!')
      await page.getByRole('button', { name: reset, exact: true }).click()
      await expect(page).toHaveURL(/\/account\/reset\/done$/)
    },
  })
})
