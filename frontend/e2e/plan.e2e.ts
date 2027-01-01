import { Page, expect, test } from '@playwright/test'
import { createUser, login, makeSeller, runBackend, setPlan, ui } from './guide'
import { createPlaylist, createSeries } from './post-collection'
import { fillBlog, makeBlogImage, submit, writeLines } from './post-paid-blog'

const save = async (page: Page, path: string): Promise<boolean> => {
  const saved = page.waitForResponse((res) => res.request().method() === 'PUT' && res.url().includes(path))
  await page.getByRole('button', { name: ui.action.save, exact: true }).click()
  return (await saved).ok()
}

test('ゲストがお支払いの設定を開くと、ログインが必要と出る', async ({ page }) => {
  await page.goto('/setting/payment')
  await expect(page.getByRole('main').getByText(ui.status.loginRequired, { exact: true })).toBeVisible()
})

test('Free の料金プランの画面に、3つのプランの料金が出る', { tag: ['@PLN-02'] }, async ({ page }) => {
  await login(page, createUser('planprice').username)
  await page.goto('/setting/payment')
  const cards = page.getByRole('main').locator('[class*="_plan_"]').filter({ has: page.locator('[class*="_price_unit_"]') })
  await expect(cards).toHaveText([/^Basic[￥¥]550/, /^Standard[￥¥]1,100/, /^Premium[￥¥]1,650/])
})

test('申し込みのボタンを2回押しても、決済の画面は1回だけ作る', { tag: ['@PLN-14'] }, async ({ page }) => {
  await login(page, createUser('planclick').username)
  let count = 0
  await page.route('**/payment/subscription/checkout', () => {
    count += 1
  })
  await page.goto('/setting/payment?mode=change')
  await page.getByRole('main').getByText('Basic', { exact: true }).click()
  await page.getByRole('main').getByRole('button', { name: ui.action.apply, exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: ui.action.apply, exact: true }).dblclick()
  await page.waitForTimeout(1000)
  expect(count).toBe(1)
})

test('Basic はシリーズを作れる', { tag: ['@PLN-06'] }, async ({ page }) => {
  const user = createUser('planbasic')
  setPlan(user.username, 'Basic')
  await login(page, user.username)
  await createSeries(page, `Basic のシリーズ ${Date.now()}`)
  await expect(page).toHaveURL(/\/manage\/series\/[0-9A-Z]{26}$/)
})

test('Free に戻ると、シリーズは残るが作れず、プレイリストは編集できる', { tag: ['@PLN-10'] }, async ({ page }) => {
  const user = createUser('planend')
  setPlan(user.username, 'Basic')
  await login(page, user.username)
  const title = `残るシリーズ ${Date.now()}`
  await createSeries(page, title)
  await expect(page).toHaveURL(/\/manage\/series\/[0-9A-Z]{26}$/)
  const series = page.url()
  for (const number of [1, 2, 3]) {
    await createPlaylist(page, `${number}つ目`)
    await expect(page).toHaveURL(/\/manage\/playlist\/[0-9A-Z]{26}$/)
  }
  const playlist = page.url()

  setPlan(user.username, 'Free')
  await page.goto('/manage/series')
  await expect(page.getByRole('main').getByText(title, { exact: true })).toBeVisible()
  await page.goto(`/userpage/series/${series.split('/').pop()}`)
  await expect(page.getByRole('main').getByText(title, { exact: true }).first()).toBeVisible()

  await createSeries(page, '作れないシリーズ')
  await expect(page.getByText(ui.error.seriesPlanRequired, { exact: true }).first()).toBeVisible()

  await page.goto(series)
  await page.getByRole('main').locator('input').first().fill(`${title} 改`)
  expect(await save(page, '/series/')).toBe(false)

  await page.goto(playlist)
  await page.getByRole('main').locator('input').first().fill('3つ目の改')
  expect(await save(page, '/playlist/')).toBe(true)

  await createPlaylist(page, '4つ目')
  await expect(page.getByText(ui.error.playlistLimit, { exact: true }).first()).toBeVisible()
})

test('プランを下げると AI とアナリティクスは使えず、有料の記事は同じ値段で出る', { tag: ['@PLN-16'] }, async ({ page }, testInfo) => {
  test.setTimeout(150_000)
  const seller = createUser('plandown')
  makeSeller(seller.username)
  setPlan(seller.username, 'Premium')
  runBackend(`from tests.e2e.plan import connect_ai; connect_ai('${seller.username}')`)
  await login(page, seller.username)

  await fillBlog(page, `下げる前の有料記事 ${Date.now()}`, makeBlogImage(testInfo.outputPath('image.jpg')))
  await writeLines(page, ['誰でも読める部分'])
  await page.getByText(ui.manage.form.sale, { exact: true }).locator('..').locator('[class*="_toggle_"]').click()
  await page.locator('.ProseMirror').last().click()
  await page.keyboard.insertText('買った人だけが読める部分')
  await page.locator('input[name="price"]').fill('300')
  const ulid = await submit(page)
  const analytics = page.getByText(ui.error.analyticsPlanRequired, { exact: true })
  const ai = page.getByText(ui.manage.blog.aiTitle, { exact: true })
  await page.goto('/manage/analytics')
  await expect(page.getByRole('main').locator('[class*="_cards_"]').first()).toBeVisible()
  await expect(analytics).toHaveCount(0)
  await page.goto('/manage/blog/create')
  await expect(ai).toBeVisible()

  setPlan(seller.username, 'Free')
  await page.goto('/manage/analytics')
  await expect(analytics).toBeVisible()
  await page.goto('/manage/blog/create')
  await expect(page.locator('.ProseMirror').first()).toBeVisible()
  await expect(ai).toHaveCount(0)

  await login(page, createUser('planreader').username)
  await page.goto(`/media/blog/${ulid}`)
  await expect(page.getByText(ui.media.blog.paywallTitle, { exact: true })).toBeVisible()
  await page.getByRole('main').getByRole('button', { name: ui.action.purchase, exact: true }).click()
  await expect(page.getByRole('dialog').getByText(/[￥¥]300/).first()).toBeVisible()
})
