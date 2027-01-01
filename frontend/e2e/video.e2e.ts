/// <reference types="node" />
import { execFileSync } from 'node:child_process'
import { truncateSync, writeFileSync } from 'node:fs'
import { Page, TestInfo, expect, test } from '@playwright/test'
import { BACKEND_DIR, MEDIA_DIR, UV, backendEnv } from './env'
import { createUser, login, ui } from './guide'

const GB = 1024 * 1024 * 1024

interface Movie {
  size: string
  seconds: number
  rate?: number
}

const makeMovie = (testInfo: TestInfo, name: string, { size, seconds, rate = 30 }: Movie): string => {
  const path = testInfo.outputPath(name)
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `testsrc=size=${size}:rate=${rate}:duration=${seconds}`, '-f', 'lavfi', '-i', `sine=duration=${seconds}`, '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', path])
  return path
}

const runEncoder = (args: string[]): void => {
  execFileSync(UV, ['run', 'python', 'manage.py', 'encode_videos', ...args], { cwd: BACKEND_DIR, env: { ...process.env, ...backendEnv }, stdio: 'pipe' })
}

const encode = (): void => runEncoder(['--once', '--limit', '1'])

const encodeRest = (): void => runEncoder(['--exit-idle', '--limit', '10', '--interval', '0'])

const submitVideo = async (page: Page, testInfo: TestInfo, title: string, movie: string, type = ui.videoType.Normal): Promise<void> => {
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

const postVideo = async (page: Page, testInfo: TestInfo, title: string, movie: string): Promise<string> => {
  await submitVideo(page, testInfo, title, movie)
  await expect(page).toHaveURL(/\/manage\/video\/(?!create)[0-9A-Z]{26}$/)
  return page.url().split('/').pop()!
}

const rowOf = async (page: Page, title: string) => {
  await page.goto('/manage/video')
  return page.getByRole('main').getByRole('row').filter({ has: page.getByText(title, { exact: true }) })
}

const play = async (page: Page): Promise<void> => {
  await expect.poll(() => page.locator('video[data-player]').evaluate((video: HTMLVideoElement) => video.readyState), { timeout: 15_000 }).toBeGreaterThan(2)
  await page.keyboard.press('Space')
}

const hoverVideo = async (page: Page): Promise<void> => {
  const box = (await page.locator('video[data-player]').boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
}

const timeOf = (page: Page): Promise<number> => page.locator('video[data-player]').evaluate((video: HTMLVideoElement) => video.currentTime)

test('投稿して変換し、再生して、削除する', { tag: ['@VID-01', '@VID-02', '@VID-03', '@VID-16'] }, async ({ page }, testInfo) => {
  test.setTimeout(180_000)
  const title = `変換の確かめ ${Date.now()}`
  const renamed = `${title} 改`
  encodeRest()
  await login(page, createUser('video').username)
  const ulid = await postVideo(page, testInfo, title, makeMovie(testInfo, 'movie.mp4', { size: '1280x720', seconds: 30 }))
  await expect(await rowOf(page, title)).toContainText(ui.manage.encode.encoding)

  encode()
  await expect(await rowOf(page, title)).toContainText(ui.manage.encode.upgrading)
  await page.goto('/media/video')
  await expect(page.getByRole('main').getByText(title)).toBeVisible()
  await page.goto(`/media/video/${ulid}`)
  const video = page.locator('video[data-player]')
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.videoHeight), { timeout: 15_000 }).toBe(480)

  await play(page)
  await expect.poll(() => timeOf(page), { timeout: 15_000 }).toBeGreaterThan(1)
  await expect.poll(() => video.evaluate((v) => (v as HTMLVideoElement & { webkitAudioDecodedByteCount: number }).webkitAudioDecodedByteCount)).toBeGreaterThan(0)

  encode()
  await expect(await rowOf(page, title)).toContainText(ui.manage.encode.done)
  await page.goto(`/media/video/${ulid}`)
  await hoverVideo(page)
  await page.getByRole('button', { name: ui.video.settings, exact: true }).click()
  await page.getByText(ui.video.quality, { exact: true }).click()
  await expect(page.getByRole('menuitemradio', { name: '720p' })).toBeVisible()

  await page.goto(`/manage/video/${ulid}`)
  await page.locator('input[name="title"]').fill(renamed)
  const saved = page.waitForResponse((res) => res.request().method() === 'PUT' && res.url().includes(ulid))
  await page.getByRole('button', { name: ui.action.save, exact: true }).click()
  expect((await saved).ok()).toBe(true)
  const row = await rowOf(page, renamed)
  await row.getByRole('checkbox').check()
  await page.getByRole('button', { name: ui.manage.header.delete, exact: true }).click()
  await page.getByRole('button', { name: ui.manage.header.delete, exact: true }).last().click()
  await expect(row).toHaveCount(0)
  await page.goto(`/media/video/${ulid}`)
  await expect(page.getByText(ui.status.notFound)).toBeVisible()
})

test('再生バーとキーとダブルクリックで移動する', { tag: ['@VID-04'] }, async ({ page }, testInfo) => {
  test.setTimeout(120_000)
  encodeRest()
  await login(page, createUser('seek').username)
  const ulid = await postVideo(page, testInfo, `移動の確かめ ${Date.now()}`, makeMovie(testInfo, 'movie.mp4', { size: '1280x720', seconds: 60 }))
  encode()
  encode()
  await page.goto(`/media/video/${ulid}`)
  const video = page.locator('video[data-player]')
  await play(page)
  await expect.poll(() => timeOf(page), { timeout: 15_000 }).toBeGreaterThan(0)
  await video.evaluate((v: HTMLVideoElement) => {
    v.pause()
    v.currentTime = 20
  })

  await page.keyboard.press('ArrowRight')
  await expect.poll(() => timeOf(page)).toBeCloseTo(30, 0)
  await page.keyboard.press('ArrowLeft')
  await expect.poll(() => timeOf(page)).toBeCloseTo(20, 0)
  const box = (await video.boundingBox())!
  await page.mouse.dblclick(box.x + box.width * 0.9, box.y + box.height / 2)
  await expect.poll(() => timeOf(page)).toBeCloseTo(30, 0)
  await page.mouse.dblclick(box.x + box.width * 0.1, box.y + box.height / 2)
  await expect.poll(() => timeOf(page)).toBeCloseTo(20, 0)

  await hoverVideo(page)
  const bar = (await page.locator('[class*="_time_slider_"]').boundingBox())!
  await page.mouse.move(bar.x + bar.width * 0.75, bar.y + bar.height / 2)
  const preview = page.locator('[class*="_thumbnail_"] img')
  await expect(preview).toBeVisible()
  await expect.poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  await page.mouse.down()
  await page.mouse.up()
  await expect.poll(() => timeOf(page)).toBeCloseTo(45, -1)
})

test('Free の上限を超える動画は上げられない', { tag: ['@VID-13'] }, async ({ page }, testInfo) => {
  await login(page, createUser('large').username)
  const path = testInfo.outputPath('large.mp4')
  writeFileSync(path, '')
  truncateSync(path, 5 * GB + 1)
  await submitVideo(page, testInfo, '大きすぎる動画', path)
  await expect(page.getByText(ui.error.fileTooLarge)).toBeVisible()
  await expect(page).toHaveURL(/\/manage\/video\/create$/)
  truncateSync(path, 0)
})

test('変換に失敗した動画は、エラーが出て、ほかの動画に影響しない', { tag: ['@VID-18'] }, async ({ page }, testInfo) => {
  test.setTimeout(180_000)
  const title = `失敗の確かめ ${Date.now()}`
  const other = `${title} の次`
  encodeRest()
  await login(page, createUser('broken').username)
  const movie = makeMovie(testInfo, 'movie.mp4', { size: '640x360', seconds: 3 })
  const ulid = await postVideo(page, testInfo, title, movie)
  execFileSync(UV, ['run', 'python', 'manage.py', 'shell', '--no-imports', '-c', `from myus.db.models.media import Video; print(Video.objects.get(ulid='${ulid}').video)`], { cwd: BACKEND_DIR, env: { ...process.env, ...backendEnv }, encoding: 'utf8', stdio: 'pipe' })
    .trim()
    .split('\n')
    .slice(-1)
    .forEach((name) => writeFileSync(`${MEDIA_DIR}/${name}`, 'broken'))
  await postVideo(page, testInfo, other, movie)

  encode()
  encode()
  await expect(await rowOf(page, title)).toContainText(ui.manage.encode.failed)
  await expect(await rowOf(page, other)).not.toContainText(ui.manage.encode.failed)
  await expect(await rowOf(page, other)).toContainText(ui.manage.encode.upgrading)
  await page.goto(`/manage/video/${ulid}`)
  await expect(page.getByText(ui.manage.video.encodeFailedNotice)).toBeVisible()
})

test('ショートは縦長の3分までだけ投稿できる', { tag: ['@VID-19'] }, async ({ page }, testInfo) => {
  test.setTimeout(120_000)
  await login(page, createUser('short').username)

  await submitVideo(page, testInfo, '横長のショート', makeMovie(testInfo, 'wide.mp4', { size: '640x360', seconds: 3 }), ui.videoType.Short)
  await expect(page.getByText(ui.error.shortPortraitRequired)).toBeVisible()
  await submitVideo(page, testInfo, '長いショート', makeMovie(testInfo, 'long.mp4', { size: '180x320', seconds: 181, rate: 2 }), ui.videoType.Short)
  await expect(page.getByText(ui.error.shortDurationLimit)).toBeVisible()
  await submitVideo(page, testInfo, '縦長のショート', makeMovie(testInfo, 'tall.mp4', { size: '360x640', seconds: 3 }), ui.videoType.Short)
  await expect(page).toHaveURL(/\/manage\/video\/(?!create)[0-9A-Z]{26}$/)
})
