import { Page, expect, test } from '@playwright/test'
import { API_URL } from './env'
import { createUser, login, makeSeller, ui } from './guide'
import { fillComic, submitComic } from './post-comic'

const URL_EXPIRE_MS = 21_000

const viewerOf = (page: Page) => page.getByRole('main').locator('[class*="_viewer_"]')
const counterOf = (page: Page) => viewerOf(page).locator('[class*="_counter_"]')
const imageOf = (page: Page) => viewerOf(page).locator('[class*="_page_"] img')

test('投稿して、1ページずつと全画面で読み、期限が切れた URL は開けない', { tag: ['@COM-01', '@COM-03'] }, async ({ page }, testInfo) => {
  test.setTimeout(120_000)
  const title = `漫画の確かめ ${Date.now()}`
  await login(page, createUser('comic').username)
  await fillComic(page, testInfo, title)
  const ulid = await submitComic(page)
  await page.goto('/manage/comic')
  await expect(page.getByRole('main').getByRole('row').filter({ has: page.getByText(title, { exact: true }) })).toHaveCount(1)
  await page.goto(`/media/comic?search=${encodeURIComponent(title)}`)
  await expect(page.getByRole('main').getByText(title, { exact: true })).toBeVisible()

  await page.goto(`/media/comic/${ulid}`)
  const sources: string[] = []
  for (let number = 1; number <= 6; number += 1) {
    await expect(counterOf(page)).toHaveText(new RegExp(`^${number}\\s*/\\s*6$`))
    await expect.poll(() => imageOf(page).evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBeGreaterThan(0)
    sources.push((await imageOf(page).getAttribute('src'))!)
    await page.keyboard.press('ArrowLeft')
  }
  expect(new Set(sources).size).toBe(6)

  await viewerOf(page).locator('[class*="_full_icon_"]').click()
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true)
  await page.keyboard.press('ArrowRight')
  await expect(counterOf(page)).toHaveText(/^5\s*\/\s*6$/)
  await viewerOf(page).locator('[class*="_full_icon_"]').click()
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false)

  const signed = sources[1]!
  const name: string = JSON.parse(Buffer.from(signed.split('/private/')[1]!.split(':')[0]!, 'base64url').toString())
  expect((await page.request.get(`${API_URL}/media/${name}`)).status()).toBe(404)

  test.info().annotations.push({ type: 'COM-05', description: '手元の配信の期限だけを確かめる' })
  expect((await page.request.get(signed)).status()).toBe(200)
  await page.waitForTimeout(URL_EXPIRE_MS)
  expect((await page.request.get(signed)).status()).toBe(403)
})

test('試し読みのページだけが、ゲストに出る', { tag: ['@COM-06'] }, async ({ page }, testInfo) => {
  test.setTimeout(120_000)
  const seller = createUser('comicseller')
  makeSeller(seller.username)
  await login(page, seller.username)
  await fillComic(page, testInfo, '試し読みの確かめ')
  await page.getByText(ui.manage.form.sale, { exact: true }).locator('..').locator('[class*="_toggle_"]').click()
  await page.locator('input[name="price"]').fill('300')
  await page.locator('input[name="freePages"]').fill('2')
  const ulid = await submitComic(page)

  await page.context().clearCookies()
  await page.evaluate(() => localStorage.clear())
  const loaded = page.waitForResponse((res) => res.url().includes(`/media/comic/${ulid}`) && res.request().resourceType() !== 'document')
  await page.goto(`/media/comic/${ulid}`)
  const { detail } = await (await loaded).json()
  expect(detail.pages).toHaveLength(2)
  await expect(counterOf(page)).toHaveText(/^1\s*\/\s*3$/)
  for (let i = 0; i < 4; i += 1) await page.keyboard.press('ArrowLeft')
  await expect(counterOf(page)).toHaveText(/^3\s*\/\s*3$/)
  await expect(page.getByText(ui.media.comic.rest, { exact: true }).first()).toBeVisible()
  await expect(page.getByText(ui.media.comic.pageRest.replace('{{count}}', '3')).first()).toBeVisible()
})
