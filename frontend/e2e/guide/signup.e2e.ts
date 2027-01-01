import { expect, test } from '@playwright/test'
import { freshIp, login, runGuide, ui } from '../guide'
import { linkOf, mailsTo, waitMail } from '../mail'

const EMAIL = 'e2e-signup@example.com'
const PASSWORD = 'Zq7kRm2pXt9w'
const USERNAME = 'e2esignup'
const NICKNAME = 'e2e登録'
const SIGNUP_SUBJECT = '【MyUs】MyUs へようこそ。登録を進めましょう'

test('アカウント登録', { tag: ['@ACC-01', '@ACC-03', '@ACC-04', '@ACC-05', '@ACC-07'] }, async ({ page }) => {
  const toast = page.getByText(ui.account.form.mailSent)
  let link = ''
  await freshIp(page)
  await page.goto('/account/login')

  await runGuide('signup', {
    s1: async ([signup = '']) => {
      await page.getByRole('main').getByRole('button', { name: signup, exact: true }).click()
      await expect(page).toHaveURL(/\/account\/signup\/email$/)
    },
    s2: async ([address = '', send = '']) => {
      await page.getByPlaceholder(address, { exact: true }).fill(EMAIL)
      await page.getByRole('button', { name: send, exact: true }).click()
      await expect(toast).toBeVisible()
    },
    s3: async () => {
      const mail = await waitMail(EMAIL, SIGNUP_SUBJECT)
      expect(mail.body).toContain('12時間')
      link = linkOf(mail, '/account/signup')
      await page.goto(link)
      await expect(page).toHaveURL(/\/account\/signup\?token=/)
    },
    s4: async () => {
      await page.getByPlaceholder(ui.account.signup.lastName, { exact: true }).fill('試験')
      await page.getByPlaceholder(ui.account.signup.firstName, { exact: true }).fill('太郎')
      await page.getByPlaceholder(ui.account.signup.username, { exact: true }).fill(USERNAME)
      await page.getByPlaceholder(ui.account.signup.nickname, { exact: true }).fill(NICKNAME)
      await page.getByPlaceholder(ui.account.form.passwordNew, { exact: true }).fill(PASSWORD)
      await page.getByPlaceholder(ui.account.form.passwordConfirm, { exact: true }).fill(PASSWORD)
    },
    s5: async ([signup = '']) => {
      await page.getByRole('main').getByRole('button', { name: signup, exact: true }).click()
      await expect(page).toHaveURL(/\/account\/login$/)
    },
  })

  await page.goto(link)
  await expect(page).toHaveURL(/\/account\/login$/)
  await login(page, USERNAME, PASSWORD)
  await page.goto('/manage/channel')
  await expect(page.getByRole('main').getByText(NICKNAME, { exact: true })).toHaveCount(1)

  await freshIp(page)
  await page.goto('/account/signup/email')
  await page.getByPlaceholder(ui.account.form.email, { exact: true }).fill(EMAIL)
  await page.getByRole('button', { name: ui.account.form.send, exact: true }).click()
  await expect(toast).toBeVisible()
  const registered = await waitMail(EMAIL, '【MyUs】すでに登録されています')
  expect(linkOf(registered, '/account/login')).not.toBe('')
  expect(mailsTo(EMAIL).filter((mail) => mail.subject === SIGNUP_SUBJECT)).toHaveLength(1)
})
