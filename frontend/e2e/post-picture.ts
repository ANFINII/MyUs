import { Locator, Page, TestInfo, expect } from '@playwright/test'
import { ui } from './guide'
import { ffmpeg } from './media'

export const makePictureImage = (testInfo: TestInfo, name: string, color: string): string => ffmpeg(testInfo.outputPath(`${name}.jpg`), ['-f', 'lavfi', '-i', `color=c=${color}:size=640x360`, '-frames:v', '1'])

export const fillPicture = async (page: Page, testInfo: TestInfo, title: string, images: string[]): Promise<void> => {
  await page.goto('/manage/picture/create')
  await page.locator('select[name="categoryUlid"]').selectOption({ index: 1 })
  await page.locator('input[name="title"]').fill(title)
  await page.locator('textarea[name="content"]').fill('UI テストで投稿した画像')
  await page.locator('input[type="file"]:not([multiple])').setInputFiles(makePictureImage(testInfo, 'cover', 'black'))
  await page.locator('input[type="file"][multiple]').setInputFiles(images)
}

export const createButton = (page: Page): Locator => page.getByRole('button', { name: ui.action.create, exact: true })

export const submitPicture = async (page: Page): Promise<string> => {
  await createButton(page).click()
  await expect(page).toHaveURL(/\/manage\/picture\/(?!create)[0-9A-Z]{26}$/)
  return page.url().split('/').pop()!
}
