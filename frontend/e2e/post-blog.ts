import { Page, expect } from '@playwright/test'
import { ui } from './guide'

export const postBlog = async (page: Page, title: string, image: string): Promise<string> => {
  await page.goto('/manage/blog/create')
  await page.locator('select[name="categoryUlid"]').selectOption({ index: 1 })
  await page.locator('input[name="title"]').fill(title)
  await page.locator('textarea[name="content"]').fill('UI テストで投稿した記事')
  await page.locator('input[type="file"][accept^="image"]').first().setInputFiles(image)
  await page.locator('.ProseMirror').first().fill('本文')
  await page.getByRole('button', { name: ui.action.create, exact: true }).click()
  await expect(page).toHaveURL(/\/manage\/blog\/(?!create)[0-9A-Z]{26}$/)
  return page.url().split('/').pop()!
}
