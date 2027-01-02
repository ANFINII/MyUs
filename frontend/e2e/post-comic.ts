import { Page, TestInfo, expect } from '@playwright/test'
import { ui } from './guide'
import { ffmpeg } from './media'

const makeImage = (testInfo: TestInfo, name: string, color: string): string => ffmpeg(testInfo.outputPath(`${name}.jpg`), ['-f', 'lavfi', '-i', `color=c=${color}:size=600x850`, '-frames:v', '1'])

export const fillComic = async (page: Page, testInfo: TestInfo, title: string): Promise<void> => {
  const cover = makeImage(testInfo, 'cover', 'black')
  const pages = ['red', 'green', 'blue', 'yellow', 'white'].map((color, i) => makeImage(testInfo, `page${i + 1}`, color))
  await page.goto('/manage/comic/create')
  await page.locator('select[name="categoryUlid"]').selectOption({ index: 1 })
  await page.locator('input[name="title"]').fill(title)
  await page.locator('textarea[name="content"]').fill('UI テストで投稿した漫画')
  await page.locator('input[type="file"]:not([multiple])').setInputFiles(cover)
  await page.locator('input[type="file"][multiple]').setInputFiles(pages)
}

export const submitComic = async (page: Page): Promise<string> => {
  await page.getByRole('button', { name: ui.action.create, exact: true }).click()
  await expect(page).toHaveURL(/\/manage\/comic\/(?!create)[0-9A-Z]{26}$/)
  return page.url().split('/').pop()!
}
