import { Page, TestInfo, expect } from '@playwright/test'
import { ui } from './guide'
import { ffmpeg } from './media'

export const makeAudio = (testInfo: TestInfo, name: string, seconds: number, args: string[] = ['-b:a', '320k']): string => ffmpeg(testInfo.outputPath(name), ['-f', 'lavfi', '-i', `sine=duration=${seconds}`, '-ac', '2', ...args])

export const postAudio = async (page: Page, testInfo: TestInfo, title: string, audio: string, lyric = '', sell?: () => Promise<void>): Promise<string> => {
  const jacket = ffmpeg(testInfo.outputPath('jacket.jpg'), ['-f', 'lavfi', '-i', 'testsrc=size=640x640', '-frames:v', '1'])
  await page.goto('/manage/audio/create')
  await page.locator('select[name="categoryUlid"]').selectOption({ index: 1 })
  await page.locator('input[name="title"]').fill(title)
  await page.locator('textarea[name="content"]').fill('UI テストで投稿した楽曲')
  await page.locator('textarea[name="lyric"]').fill(lyric)
  await page.locator('input[type="file"][accept^="image"]').setInputFiles(jacket)
  await page.locator('input[type="file"][accept="audio/*"]').setInputFiles(audio)
  await sell?.()
  await page.getByRole('button', { name: ui.action.create, exact: true }).click()
  await expect(page).toHaveURL(/\/manage\/audio\/(?!create)[0-9A-Z]{26}$/)
  return page.url().split('/').pop()!
}
