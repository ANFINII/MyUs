/// <reference types="node" />
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { Page, TestInfo, expect, test } from '@playwright/test'
import { createUser, login, ui } from './guide'
import { encodeAll, ffmpeg } from './media'

const makeAudio = (testInfo: TestInfo, name: string, seconds: number, args: string[] = ['-b:a', '320k']): string => ffmpeg(testInfo.outputPath(name), ['-f', 'lavfi', '-i', `sine=duration=${seconds}`, '-ac', '2', ...args])

const postAudio = async (page: Page, testInfo: TestInfo, title: string, audio: string, lyric = ''): Promise<string> => {
  const jacket = ffmpeg(testInfo.outputPath('jacket.jpg'), ['-f', 'lavfi', '-i', 'testsrc=size=640x640', '-frames:v', '1'])
  await page.goto('/manage/audio/create')
  await page.locator('select[name="categoryUlid"]').selectOption({ index: 1 })
  await page.locator('input[name="title"]').fill(title)
  await page.locator('textarea[name="content"]').fill('UI テストで投稿した楽曲')
  await page.locator('textarea[name="lyric"]').fill(lyric)
  await page.locator('input[type="file"][accept^="image"]').setInputFiles(jacket)
  await page.locator('input[type="file"][accept="audio/*"]').setInputFiles(audio)
  await page.getByRole('button', { name: ui.action.create, exact: true }).click()
  await expect(page).toHaveURL(/\/manage\/audio\/(?!create)[0-9A-Z]{26}$/)
  return page.url().split('/').pop()!
}

const rowOf = async (page: Page, title: string) => {
  await page.goto('/manage/audio')
  return page.getByRole('main').getByRole('row').filter({ has: page.getByText(title, { exact: true }) })
}

const player = (page: Page) => page.locator('audio')
const timeOf = (page: Page): Promise<number> => player(page).evaluate((audio: HTMLAudioElement) => audio.currentTime)
const isPaused = (page: Page): Promise<boolean> => player(page).evaluate((audio: HTMLAudioElement) => audio.paused)
const sourceOf = (page: Page): Promise<string> => player(page).evaluate((audio: HTMLAudioElement) => audio.currentSrc)

const probe = async (page: Page, testInfo: TestInfo): Promise<string> => {
  const path = testInfo.outputPath('converted.mp3')
  writeFileSync(path, await (await page.request.get(await sourceOf(page))).body())
  return execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,bit_rate', '-of', 'csv=p=0', path], { encoding: 'utf8' }).trim()
}

const playDetail = async (page: Page, ulid: string): Promise<void> => {
  await page.goto(`/media/audio/${ulid}`)
  await page.getByRole('main').getByRole('button', { name: ui.player.play, exact: true }).click()
  await expect.poll(() => timeOf(page), { timeout: 15_000 }).toBeGreaterThan(0.5)
}

test('320kbps の MP3 を投稿して、一覧と詳細で聴く', { tag: ['@AUD-01', '@AUD-04', '@AUD-05', '@AUD-12'] }, async ({ page }, testInfo) => {
  test.setTimeout(120_000)
  const prefix = `聴く確かめ ${Date.now()}`
  await login(page, createUser('audio').username)
  const audio = makeAudio(testInfo, 'song.mp3', 8)
  const first = await postAudio(page, testInfo, `${prefix} 1`, audio)
  await postAudio(page, testInfo, `${prefix} 2`, audio)
  encodeAll()
  await expect(await rowOf(page, `${prefix} 1`)).toContainText(ui.manage.encode.done)

  await page.goto(`/media/audio/${first}`)
  const button = page.getByRole('main').getByRole('button', { name: ui.player.play, exact: true })
  await expect(button).toBeVisible()
  await expect(player(page)).toHaveCount(0)
  await button.click()
  await expect.poll(() => timeOf(page), { timeout: 15_000 }).toBeGreaterThan(0.5)
  await page.getByRole('main').getByRole('button', { name: ui.player.pause, exact: true }).click()
  expect(await isPaused(page)).toBe(true)
  await expect(button).toBeVisible()

  await page.goto(`/media/audio?search=${encodeURIComponent(prefix)}`)
  const cards = page.getByRole('main').locator('[class*="_jacket_"]')
  await expect(cards).toHaveCount(2)
  await cards.first().click()
  await expect.poll(() => timeOf(page), { timeout: 15_000 }).toBeGreaterThan(0.5)
  const source = await sourceOf(page)
  await expect.poll(() => sourceOf(page), { timeout: 20_000 }).not.toBe(source)
  await expect.poll(() => isPaused(page)).toBe(false)

  const before = await timeOf(page)
  await page.getByRole('main').getByText(`${prefix} 1`, { exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/media/audio/${first}$`))
  await expect.poll(() => timeOf(page)).toBeGreaterThan(before)
  expect(await isPaused(page)).toBe(false)
})

test('WAV と FLAC は 320kbps の MP3 になって再生できる', { tag: ['@AUD-02'] }, async ({ page }, testInfo) => {
  test.setTimeout(120_000)
  await login(page, createUser('lossless').username)
  const ulids = [await postAudio(page, testInfo, 'WAV の確かめ', makeAudio(testInfo, 'song.wav', 5, [])), await postAudio(page, testInfo, 'FLAC の確かめ', makeAudio(testInfo, 'song.flac', 5, []))]
  encodeAll()
  for (const ulid of ulids) {
    await playDetail(page, ulid)
    expect(await probe(page, testInfo)).toBe('mp3,320000')
  }
})

test('128kbps の MP3 は、投稿できるが公開されない', { tag: ['@AUD-03'] }, async ({ page }, testInfo) => {
  const title = `低い音質の確かめ ${Date.now()}`
  await login(page, createUser('lowrate').username)
  const ulid = await postAudio(page, testInfo, title, makeAudio(testInfo, 'low.mp3', 5, ['-b:a', '128k']))
  encodeAll()
  await expect(await rowOf(page, title)).toContainText(ui.manage.encode.lowBitRate)
  await page.goto(`/media/audio?search=${encodeURIComponent(title)}`)
  await expect(page.getByRole('main').locator('[class*="_jacket_"]')).toHaveCount(0)
  await page.context().clearCookies()
  await page.goto(`/media/audio/${ulid}`)
  await expect(page.getByText(ui.status.notFound)).toBeVisible()
})

test('歌詞に時刻を付けると、行が光って、押した行から再生する', { tag: ['@AUD-07'] }, async ({ page }, testInfo) => {
  test.setTimeout(120_000)
  await login(page, createUser('lyric').username)
  const ulid = await postAudio(page, testInfo, '歌詞の確かめ', makeAudio(testInfo, 'song.mp3', 20), '1行目\n2行目')
  encodeAll()

  await page.goto(`/manage/audio/${ulid}`)
  await page.getByRole('button', { name: ui.manage.lyric.open, exact: true }).click()
  const record = page.getByRole('button', { name: ui.manage.lyric.record, exact: true })
  const editor = page.locator('[class*="_editor_"] audio')
  for (const time of [1, 8]) {
    await editor.evaluate((audio: HTMLAudioElement, seconds) => {
      audio.currentTime = seconds
    }, time)
    await record.click()
  }
  await page.getByRole('button', { name: ui.manage.lyric.apply, exact: true }).click()
  await expect(page.locator('textarea[name="lyric"]')).toHaveValue(/\[00:01\.00\]1行目/)
  const saved = page.waitForResponse((res) => res.request().method() === 'PUT' && res.url().includes(ulid))
  await page.getByRole('button', { name: ui.action.save, exact: true }).click()
  expect((await saved).ok()).toBe(true)

  await playDetail(page, ulid)
  const line = (text: string) => page.getByRole('main').getByText(text, { exact: true })
  await expect(line('1行目')).toHaveClass(/_active_/)
  await line('2行目').click()
  await expect.poll(() => timeOf(page)).toBeGreaterThanOrEqual(8)
  await expect(line('2行目')).toHaveClass(/_active_/)
})
