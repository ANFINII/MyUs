import { Page, expect, test } from '@playwright/test'
import { APP_URL, PASSWORD } from './env'
import { createUser, expireToken, freshIp, login, openProfileMenu, submitLogin, ui } from './guide'
import { linkOf, mailsTo, waitMail } from './mail'

const CHANGE_SUBJECT = '【MyUs】メールアドレスの変更を完了しましょう'
const CHANGED_SUBJECT = '【MyUs】メールアドレスを変更しました'

const openEmailChange = async (page: Page): Promise<void> => {
  await openProfileMenu(page, ui.profileMenu.account)
  await page.getByRole('button', { name: ui.action.edit, exact: true }).click()
  await page.getByRole('main').getByRole('button', { name: ui.setting.email.change, exact: true }).click()
  await expect(page).toHaveURL(/\/setting\/email\/change$/)
}

const sendEmailChange = async (page: Page, email: string, password: string): Promise<void> => {
  await page.getByPlaceholder(ui.setting.email.new, { exact: true }).fill(email)
  await page.getByPlaceholder(ui.setting.password.old, { exact: true }).fill(password)
  await page.getByRole('button', { name: ui.account.form.send, exact: true }).click()
}

test('パスワードを間違えると、メールアドレス変更のメールは送られない', { tag: ['@ACC-48'] }, async ({ page }) => {
  const { username } = createUser('mail')
  const newEmail = `new-${username}@example.com`
  await login(page, username)
  await openEmailChange(page)

  await freshIp(page)
  await sendEmailChange(page, newEmail, `${PASSWORD}x`)
  await expect(page.getByText(ui.error.currentPasswordWrong)).toBeVisible()
  await sendEmailChange(page, newEmail, PASSWORD)
  await expect(page.getByText(ui.account.form.mailSent)).toBeVisible()
  await waitMail(newEmail, CHANGE_SUBJECT)
  expect(mailsTo(newEmail)).toHaveLength(1)
})

test('メールアドレスを変える', { tag: ['@ACC-47', '@ACC-49'] }, async ({ page }) => {
  const { username, email } = createUser('mail')
  const newEmail = `new-${username}@example.com`
  await login(page, username)
  await openEmailChange(page)
  await freshIp(page)
  await sendEmailChange(page, newEmail, PASSWORD)
  const mail = await waitMail(newEmail, CHANGE_SUBJECT)
  expect(mail.body).toContain('変更を完了する')
  const link = linkOf(mail, '/setting/email/confirm')
  const expired = new URL(link)
  expired.searchParams.set('token', expireToken(expired.searchParams.get('token') ?? ''))

  await page.goto(expired.href)
  await expect(page).toHaveURL(/\/account\/login$/)
  await login(page, email)
  await page.goto(link)
  await expect(page).toHaveURL(/\/account\/login$/)
  await page.goto('/setting/profile')
  await expect(page.getByText(ui.status.loginRequired)).toBeVisible()
  await submitLogin(page, email, PASSWORD)
  await expect(page.getByText(ui.error.loginFailed)).toBeVisible()
  await login(page, newEmail)

  const changed = await waitMail(email, CHANGED_SUBJECT)
  expect(changed.body).not.toContain(newEmail)
  expect(changed.body).not.toContain(`href="${APP_URL}`)

  await page.goto(link)
  await expect(page).toHaveURL(/\/account\/login$/)
  await login(page, newEmail)
  expect(mailsTo(email).filter((sent) => sent.subject === CHANGED_SUBJECT)).toHaveLength(1)
})
