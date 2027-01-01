import { Page, expect, test } from '@playwright/test'
import { API_URL } from './env'
import { createUser, login, makeSeller, ui } from './guide'
import { ffmpeg } from './media'

const postBlog = async (page: Page, title: string, image: string): Promise<string> => {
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

const makeImage = (path: string): string => ffmpeg(path, ['-f', 'lavfi', '-i', 'color=c=red:size=640x360', '-frames:v', '1'])

const dialogOf = (page: Page) => page.getByRole('dialog')

const createSeries = async (page: Page, title: string): Promise<void> => {
  await page.goto('/manage/series')
  await page.getByRole('button', { name: ui.manage.button.new, exact: true }).click()
  await dialogOf(page).locator('select').selectOption('Blog')
  await dialogOf(page).locator('input').fill(title)
  await dialogOf(page).getByRole('button', { name: ui.action.create, exact: true }).click()
}

const createPlaylist = async (page: Page, title: string): Promise<void> => {
  await page.goto('/manage/playlist')
  await page.getByRole('button', { name: ui.manage.button.new, exact: true }).click()
  await dialogOf(page).locator('input:not([type="checkbox"])').fill(title)
  await dialogOf(page).getByRole('button', { name: ui.action.create, exact: true }).click()
}

test('ヘッダーの検索で、タイトルの一部から作品が出る', { tag: ['@SRC-01'] }, async ({ page }, testInfo) => {
  const key = `${Date.now()}`
  const title = `検索される記事 ${key} の題名`
  await login(page, createUser('search').username)
  await postBlog(page, title, makeImage(testInfo.outputPath('image.jpg')))
  await page.goto('/media/blog')
  const input = page.locator('header').getByPlaceholder(ui.input.search, { exact: true })
  await input.fill(key)
  await input.press('Enter')
  await expect(page).toHaveURL(new RegExp(`search=${key}`))
  await expect(page.getByRole('main').getByText(title, { exact: true })).toBeVisible()
  await expect(page.getByRole('main').getByText('ブログテスト1', { exact: true })).toHaveCount(0)
})

test('シリーズを作って作品を足すと、詳細の横に順番に並ぶ', { tag: ['@SER-01'] }, async ({ page }, testInfo) => {
  test.setTimeout(150_000)
  const user = createUser('series')
  makeSeller(user.username)
  await login(page, user.username)
  const image = makeImage(testInfo.outputPath('image.jpg'))
  const first = `前編 ${Date.now()}`
  const second = `後編 ${Date.now()}`
  const ulid = await postBlog(page, first, image)
  await postBlog(page, second, image)
  const title = `続きもの ${Date.now()}`
  await createSeries(page, title)
  await expect(page).toHaveURL(/\/manage\/series\/[0-9A-Z]{26}$/)

  const main = page.getByRole('main')
  const candidates = main.locator('select').last()
  const add = main.getByRole('button', { name: ui.action.add, exact: true })
  for (const label of [first, second]) {
    await candidates.selectOption({ label })
    await add.click()
  }
  const saved = page.waitForResponse((res) => res.request().method() === 'PUT' && res.url().includes('/series/'))
  await main.getByRole('button', { name: ui.action.save, exact: true }).click()
  expect((await saved).ok()).toBe(true)

  await page.goto(`/media/blog/${ulid}`)
  const series = page.getByRole('main').locator('section').filter({ has: page.getByRole('link', { name: title, exact: true }) }).last()
  await expect(series.locator('ol li')).toHaveText([new RegExp(first), new RegExp(second)])
})

test('Free はシリーズを作れず、プランの案内が出る', { tag: ['@SER-04'] }, async ({ page }) => {
  await login(page, createUser('seriesfree').username)
  await createSeries(page, '作れないシリーズ')
  await expect(page.getByText(ui.error.seriesPlanRequired, { exact: true }).first()).toBeVisible()
  await page.goto('/manage/series')
  await expect(page.getByRole('main').getByText('作れないシリーズ', { exact: true })).toHaveCount(0)
})

test('プレイリストを作ってオーディオを足すと、同じ曲は1回だけ入る', { tag: ['@SER-05'] }, async ({ page }) => {
  await login(page, createUser('playlist').username)
  const title = `プレイリスト ${Date.now()}`
  await createPlaylist(page, title)
  await expect(page).toHaveURL(/\/manage\/playlist\/[0-9A-Z]{26}$/)
  const playlist = page.url().split('/').pop()!

  await page.goto('/media/audio')
  await page.getByRole('main').locator('a[href^="/media/audio/"]').first().click()
  await expect(page).toHaveURL(/\/media\/audio\/[0-9A-Z]{26}$/)
  await expect(page.getByRole('main').getByRole('button', { name: ui.subscribe.subscribe, exact: true })).toBeVisible()
  await page.getByTitle(ui.playlist.add, { exact: true }).first().click()
  const added = page.waitForResponse((res) => res.request().method() === 'POST' && res.url().endsWith(`/playlist/${playlist}/audio`))
  await dialogOf(page).getByRole('button', { name: ui.action.add, exact: true }).click()
  const response = await added
  await expect(dialogOf(page).getByRole('button', { name: ui.action.delete, exact: true })).toBeVisible()
  const again = await page.request.post(`${API_URL}/api/media/collection/playlist/${playlist}/audio`, { data: response.request().postDataJSON() })
  expect(again.ok()).toBe(true)

  await page.goto('/manage/playlist')
  const row = page.getByRole('main').getByRole('row').filter({ has: page.getByText(title, { exact: true }) })
  await expect(row.locator('td[class*="number"]')).toHaveText('1')
})

test('Free はプレイリストを3つまで作れる', { tag: ['@SER-06'] }, async ({ page }) => {
  await login(page, createUser('playlistfree').username)
  for (const number of [1, 2, 3]) {
    await createPlaylist(page, `${number}つ目`)
    await expect(page).toHaveURL(/\/manage\/playlist\/[0-9A-Z]{26}$/)
  }
  await createPlaylist(page, '4つ目')
  await expect(page.getByText(ui.error.playlistLimit, { exact: true }).first()).toBeVisible()
  await page.goto('/manage/playlist')
  await expect(page.getByRole('main').getByRole('row').filter({ hasText: 'つ目' })).toHaveCount(3)
})
