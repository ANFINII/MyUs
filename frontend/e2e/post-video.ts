/// <reference types="node" />
import { execFileSync } from 'node:child_process'
import { Page, TestInfo, expect } from '@playwright/test'
import { ui } from './guide'

interface Movie {
  size: string
  seconds: number
  rate?: number
}

export const makeMovie = (testInfo: TestInfo, name: string, { size, seconds, rate = 30 }: Movie): string => {
  const path = testInfo.outputPath(name)
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `testsrc=size=${size}:rate=${rate}:duration=${seconds}`, '-f', 'lavfi', '-i', `sine=duration=${seconds}`, '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', path])
  return path
}

export const submitVideo = async (page: Page, testInfo: TestInfo, title: string, movie: string, type = ui.videoType.Normal): Promise<void> => {
  const thumbnail = testInfo.outputPath('thumbnail.jpg')
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=size=1280x720', '-frames:v', '1', thumbnail])
  await page.goto('/manage/video/create')
  await page.getByRole('main').getByText(type, { exact: true }).click()
  await page.locator('select[name="categoryUlid"]').selectOption({ index: 1 })
  await page.locator('input[name="title"]').fill(title)
  await page.locator('textarea[name="content"]').fill('UI テストで投稿した動画')
  await page.locator('input[type="file"][accept^="image"]').setInputFiles(thumbnail)
  await page.locator('input[type="file"][accept="video/*"]').setInputFiles(movie)
  await page.getByRole('button', { name: ui.action.create, exact: true }).click()
}

export const postVideo = async (page: Page, testInfo: TestInfo, title: string, movie: string): Promise<string> => {
  await submitVideo(page, testInfo, title, movie)
  await expect(page).toHaveURL(/\/manage\/video\/(?!create)[0-9A-Z]{26}$/)
  return page.url().split('/').pop()!
}
