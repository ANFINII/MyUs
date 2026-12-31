/// <reference types="node" />
import { execFileSync } from 'node:child_process'
import { expect, test } from '@playwright/test'
import { BACKEND_DIR, UV, backendEnv } from '../env'
import { login, runGuide, ui } from '../guide'

const makeFile = (path: string, args: string[]): string => {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args, path])
  return path
}

test('動画', async ({ page }, testInfo) => {
  const title = `UI テストの動画 ${Date.now()}`
  const movie = makeFile(testInfo.outputPath('movie.mp4'), ['-f', 'lavfi', '-i', 'testsrc=size=1280x720:rate=30:duration=3', '-c:v', 'libx264', '-pix_fmt', 'yuv420p'])
  const thumbnail = makeFile(testInfo.outputPath('thumbnail.jpg'), ['-f', 'lavfi', '-i', 'testsrc=size=1280x720', '-frames:v', '1'])
  let detailPath = ''
  await login(page, 'xiaoyan')

  await runGuide('video', {
    s1: async (_, text) => {
      expect(text).toContain(ui.cloudMenu.manage)
      const cloud = page.locator('header nav > div').nth(-3)
      await cloud.click()
      await cloud.getByText(ui.cloudMenu.manage, { exact: true }).click()
      await page.getByRole('main').getByRole('button', { name: 'Video' }).click()
      await page.getByRole('button', { name: ui.manage.button.new, exact: true }).click()

      await page.locator('select[name="categoryUlid"]').selectOption({ index: 1 })
      await page.locator('input[name="title"]').fill(title)
      await page.locator('textarea[name="content"]').fill('UI テストで投稿した動画')
      await page.locator('input[type="file"][accept^="image"]').setInputFiles(thumbnail)
      await page.locator('input[type="file"][accept="video/*"]').setInputFiles(movie)
      await page.getByRole('button', { name: ui.action.create, exact: true }).click()
      await expect(page).toHaveURL(/\/manage\/video\/(?!create)[0-9A-Z]{26}$/)
      detailPath = `/media/video/${page.url().split('/').pop()}`
    },
    s2: { skip: '大きなファイルの分割と、途中で閉じたときの動きは確かめていない' },
    s3: async () => {
      execFileSync(UV, ['run', 'python', 'manage.py', 'encode_videos', '--once', '--limit', '1'], { cwd: BACKEND_DIR, env: { ...process.env, ...backendEnv } })
      await page.goto(detailPath)
      await expect(page.getByRole('main').getByText(title)).toBeVisible()
      await expect(page.locator('video[data-player]')).toBeVisible()
    },
    s4: async ([normal = '', short = '']) => {
      await page.goto(detailPath.replace('/media/', '/manage/'))
      await expect(page.getByRole('button', { name: normal })).toBeDisabled()
      await expect(page.getByRole('button', { name: short })).toBeDisabled()
    },
  })
})
