import { Browser, BrowserContext, Locator, Page, expect } from '@playwright/test'
import { createUser, login, makeSeller, runBackend, ui } from './guide'
import { fillBlog, makeBlogImage, submit, writeLines } from './post-paid-blog'

export interface Member {
  context: BrowserContext
  page: Page
  username: string
}

export const openUser = async (browser: Browser, prefix: string, isSeller = false): Promise<Member> => {
  const context = await browser.newContext()
  const page = await context.newPage()
  const user = createUser(prefix)
  if (isSeller) makeSeller(user.username)
  await login(page, user.username)
  return { context, page, ...user }
}

export const pay = (username: string, kind: string, ulid: string): void => {
  runBackend(`from tests.e2e.purchase import pay; pay('${username}', '${kind}', '${ulid}')`)
}

export const refund = (username: string, ulid: string): void => {
  runBackend(`from tests.e2e.purchase import refund; refund('${username}', '${ulid}')`)
}

export const saleToggle = (page: Page): Locator => page.getByText(ui.manage.form.sale, { exact: true }).locator('..').locator('[class*="_toggle_"]')

export const FREE = '誰でも読める部分'
export const PAID = '買った人だけが読める部分'

export const postPaidBlog = async (page: Page, title: string, image: string, price = '300', paidImage = ''): Promise<string> => {
  await fillBlog(page, title, image)
  await writeLines(page, [FREE])
  await saleToggle(page).click()
  await page.locator('.ProseMirror').last().click()
  await page.keyboard.insertText(PAID)
  if (paidImage) {
    await page.keyboard.press('Enter')
    await page.locator('[class*="_toolbar_"] input[type="file"]').last().setInputFiles(paidImage)
    await page.getByRole('button', { name: ui.textEditor.insert, exact: true }).click()
  }
  await page.locator('input[name="price"]').fill(price)
  return submit(page)
}

export const makeImage = makeBlogImage

export const buyButton = (page: Page): Locator => page.getByRole('main').getByRole('button', { name: ui.action.purchase, exact: true })

export const expectToast = async (page: Page, text: string): Promise<void> => {
  await expect(page.getByText(text, { exact: true }).first()).toBeVisible()
}

export const productOf = async (page: Page, path: string): Promise<string> => {
  const loaded = page.waitForResponse((res) => res.url().includes(path) && res.request().resourceType() !== 'document')
  await page.goto(path)
  const { detail } = await (await loaded).json()
  return detail.product.ulid
}

export const expire = (username: string, kind: string, ulid: string): void => {
  runBackend(`from tests.e2e.purchase import expire; expire('${username}', '${kind}', '${ulid}')`)
}
