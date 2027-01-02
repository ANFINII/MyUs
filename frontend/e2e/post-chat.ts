import { Page, expect } from '@playwright/test'
import { ui } from './guide'

export const createChat = async (page: Page, title: string, image: string, price?: string): Promise<string> => {
  await page.goto('/manage/chat/create')
  await page.locator('select[name="categoryUlid"]').selectOption({ index: 1 })
  await page.locator('input[name="title"]').fill(title)
  await page.locator('textarea[name="content"]').fill('UI テストで作った部屋')
  await page.locator('input[type="file"]').setInputFiles(image)
  if (price) {
    await page.getByText(ui.manage.form.sale, { exact: true }).locator('..').locator('[class*="_toggle_"]').click()
    await page.locator('input[name="price"]').fill(price)
  }
  await page.getByRole('button', { name: ui.action.create, exact: true }).click()
  await expect(page).toHaveURL(/\/manage\/chat\/(?!create)[0-9A-Z]{26}$/)
  return page.url().split('/').pop()!
}
