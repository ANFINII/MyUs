import { Page, expect } from '@playwright/test'
import { ui } from './guide'
import { ffmpeg } from './media'

export const fillBlog = async (page: Page, title: string, image: string): Promise<void> => {
  await page.goto('/manage/blog/create')
  await page.locator('select[name="categoryUlid"]').selectOption({ index: 1 })
  await page.locator('input[name="title"]').fill(title)
  await page.locator('textarea[name="content"]').fill('UI テストで投稿した記事')
  await page.locator('input[type="file"][accept^="image"]').first().setInputFiles(image)
}

export const submit = async (page: Page): Promise<string> => {
  await page.getByRole('button', { name: ui.action.create, exact: true }).click()
  await expect(page).toHaveURL(/\/manage\/blog\/(?!create)[0-9A-Z]{26}$/)
  return page.url().split('/').pop()!
}

export const makeBlogImage = (path: string): string => ffmpeg(path, ['-f', 'lavfi', '-i', 'testsrc=size=640x360', '-frames:v', '1'])

export const writeLines = async (page: Page, lines: string[]): Promise<void> => {
  await page.locator('.ProseMirror').first().click()
  for (const line of lines) {
    await page.keyboard.insertText(line)
    await page.keyboard.press('Enter')
  }
}
