import { Page, TestInfo, expect, test } from '@playwright/test'
import { createUser, login, makeSeller, runBackend, setPlan, ui } from './guide'
import { encodeAll, ffmpeg } from './media'
import { postBlog } from './post-blog'
import { makeMovie, postVideo } from './post-video'

const pages = ui.manage.advertise

const callAd = (code: string): string => runBackend(`from tests.e2e import advertise; advertise.${code}`).trim().split('\n').at(-1) ?? ''

const makeImage = (testInfo: TestInfo): string => ffmpeg(testInfo.outputPath('image.jpg'), ['-f', 'lavfi', '-i', 'color=c=blue:size=640x360', '-frames:v', '1'])

const today = (): number[] => callAd('today()').split('-').map(Number)

const openFixtureBlog = async (page: Page): Promise<void> => {
  await page.goto('/media/blog')
  await page.getByRole('main').getByText('ブログテスト1', { exact: true }).click()
  await expect(page).toHaveURL(/\/media\/blog\/[0-9A-Z]{26}$/)
}

const adRow = async (page: Page, title: string) => {
  await page.goto('/manage/advertise')
  return page.getByRole('main').getByRole('row').filter({ has: page.getByText(title, { exact: true }) })
}

const createPersonalAd = async (page: Page, title: string, image: string): Promise<void> => {
  await page.goto('/manage/advertise/create')
  const main = page.getByRole('main')
  await main.getByText(pages.one, { exact: true }).click()
  await main.locator('input[name="title"]').fill(title)
  await main.locator('input[name="url"]').fill('https://example.com')
  await main.locator('textarea[name="content"]').fill(title)
  await main.locator('input[type="file"][accept="image/*"]').setInputFiles(image)
  await main.locator(`button[id="${ui.manage.form.displayPeriod}"]`).click()
  await main.getByRole('button', { name: ui.input.decide, exact: true }).click()
  await main.page().getByRole('button', { name: ui.action.create, exact: true }).click()
  await expect(page).toHaveURL(/\/manage\/advertise(\/[0-9A-Z]{26})?(\?.*)?$/)
}

test.afterEach(() => {
  callAd('stop_ads()')
})

test('Basic の個別広告は、自分の作品の詳細の横に1件出る', { tag: ['@ADS-01'] }, async ({ page }, testInfo) => {
  const user = createUser('adone')
  setPlan(user.username, 'Basic')
  await login(page, user.username)
  const image = makeImage(testInfo)
  const titles = [`e2e広告 個別1 ${Date.now()}`, `e2e広告 個別2 ${Date.now()}`]
  for (const title of titles) await createPersonalAd(page, title, image)
  const blog = await postBlog(page, `広告を出す記事 ${Date.now()}`, image)

  const personal = page.waitForResponse((res) => res.url().includes('/advertise/personal/'))
  await page.goto(`/media/blog/${blog}`)
  const items = ((await (await personal).json()) as { items: { title: string }[] }).items
  expect(items).toHaveLength(1)
  expect(titles).toContain(items[0]!.title)
  await expect(page.getByRole('main').getByText(items[0]!.title, { exact: true })).toBeVisible()
})

test('ゲストは本編の前の全体広告を5秒で飛ばせて、予算を使い切ると掲載が終わる', { tag: ['@ADS-05', '@ADS-15'] }, async ({ page }, testInfo) => {
  test.setTimeout(240_000)
  encodeAll()
  const advertiser = createUser('adowner')
  const poster = createUser('adposter')
  await login(page, poster.username)
  const ulid = await postVideo(page, testInfo, `広告が流れる動画 ${Date.now()}`, makeMovie(testInfo, 'movie.mp4', { size: '640x360', seconds: 20 }))
  encodeAll()
  const title = `e2e広告 動画 ${Date.now()}`
  const movie = makeMovie(testInfo, 'advertise.mp4', { size: '640x360', seconds: 12 })
  const image = makeImage(testInfo)
  callAd(`create_ad('${advertiser.username}', '${title}', '${image}', '${movie}', play_amount=598)`)

  await page.context().clearCookies()
  await page.goto(`/media/video/${ulid}`)
  const screen = page.locator('[class*="_media_detail_video_"]')
  const skip = screen.getByRole('button', { name: ui.advertise.skip, exact: true })
  const time = () => screen.locator('video').first().evaluate((video: HTMLVideoElement) => video.currentTime)
  await expect.poll(time, { timeout: 15_000 }).toBeGreaterThan(1)
  expect(await time()).toBeLessThan(5)
  await expect(skip).toBeHidden()
  await skip.click({ timeout: 15_000 })
  const main = screen.locator('video[data-player]')
  await expect.poll(() => main.evaluate((video: HTMLVideoElement) => video.currentTime), { timeout: 15_000 }).toBeGreaterThan(1)

  await login(page, createUser('adviewer').username)
  const played = page.waitForResponse((res) => res.request().method() === 'POST' && res.url().endsWith('/log'), { timeout: 30_000 })
  await page.goto(`/media/video/${ulid}`)
  expect((await played).ok()).toBe(true)

  await login(page, advertiser.username)
  await expect(await adRow(page, title)).toContainText(pages.statusEnded)

  await page.context().clearCookies()
  const global = page.waitForResponse((res) => res.url().includes('/advertise/global'))
  await page.goto(`/media/video/${ulid}`)
  const { items } = (await (await global).json()) as { items: { title: string }[] }
  expect(items.map((item) => item.title)).not.toContain(title)
})

test('動画の広告は画面を押すと止まり、止めた間だけ「詳しく見る」が出る', { tag: ['@ADS-26'] }, async ({ page, context }, testInfo) => {
  test.setTimeout(240_000)
  encodeAll()
  const advertiser = createUser('adstop')
  await login(page, createUser('adstoppost').username)
  const ulid = await postVideo(page, testInfo, `広告を止める動画 ${Date.now()}`, makeMovie(testInfo, 'movie.mp4', { size: '640x360', seconds: 20 }))
  encodeAll()
  const title = `e2e広告 停止 ${Date.now()}`
  callAd(`create_ad('${advertiser.username}', '${title}', '${makeImage(testInfo)}', '${makeMovie(testInfo, 'advertise.mp4', { size: '640x360', seconds: 30 })}')`)

  const clicks: string[] = []
  page.on('request', (req) => {
    if (req.method() === 'POST' && req.url().endsWith('/log') && req.postDataJSON().type === 'Click') clicks.push(req.url())
  })
  await context.route('https://example.com/**', (route) => route.fulfill({ contentType: 'text/html', body: title }))
  await page.route(/\/advertise\/global/, async (route) => {
    const response = await route.fetch()
    const json = (await response.json()) as { items: { author: { avatar: string } }[] }
    for (const item of json.items) item.author.avatar = '/image/ogp.png'
    await route.fulfill({ response, json })
  })
  await context.clearCookies()
  await page.setViewportSize({ width: 1600, height: 900 })
  await page.goto(`/media/video/${ulid}`)
  const screen = page.locator('[class*="_media_detail_video_"]')
  const detail = screen.getByRole('button', { name: ui.advertise.detail, exact: true })
  const video = screen.locator('video').first()
  const time = () => video.evaluate((element: HTMLVideoElement) => element.currentTime)
  const isPaused = () => video.evaluate((element: HTMLVideoElement) => element.paused)
  await expect.poll(time, { timeout: 15_000 }).toBeGreaterThan(1)
  await expect(detail).toBeHidden()

  await video.click({ force: true })
  await expect(detail).toBeVisible()
  await expect(screen.getByText(title, { exact: true })).toBeVisible()
  await expect.poll(() => screen.locator('img').boundingBox()).toMatchObject({ width: 40, height: 40 })
  const corner = screen.locator('[class*="_rest_"], [class*="_skip_"]')
  for (const size of [{ width: 390, height: 800 }, { width: 1600, height: 900 }]) {
    await page.setViewportSize(size)
    await expect.poll(async () => (await corner.boundingBox())?.width).toBe(110)
    await expect
      .poll(async () => {
        const [box, cornerBox] = [await detail.boundingBox(), await corner.boundingBox()]
        return [(cornerBox?.y ?? 0) - (box?.y ?? 0), (cornerBox?.height ?? 0) - (box?.height ?? 0)]
      })
      .toEqual([0, 0])
  }
  await expect.poll(async () => (await screen.locator('[class*="_info_"]').boundingBox())?.width).toBe(400)
  const stopped = await time()
  await page.waitForTimeout(1_000)
  expect(await time()).toBe(stopped)
  expect(context.pages()).toHaveLength(1)
  expect(clicks).toHaveLength(0)

  await video.click({ force: true })
  await expect(detail).toBeHidden()
  await expect.poll(time).toBeGreaterThan(stopped)

  await video.click({ force: true })
  const opened = context.waitForEvent('page')
  await detail.click()
  await expect(await opened).toHaveURL('https://example.com/')
  expect(await isPaused()).toBe(true)
  expect(clicks).toHaveLength(1)
})

test('全体広告の申し込みの画面に、料金と支払・返金の条件が出る', { tag: ['@ADS-09'] }, async ({ page }, testInfo) => {
  await login(page, createUser('adform').username)
  await page.goto('/manage/advertise/create')
  const main = page.getByRole('main')
  await main.getByText(pages.all, { exact: true }).click()
  await main.locator('input[type="file"][accept="image/*"]').setInputFiles(makeImage(testInfo))
  const total = main.locator('[class*="_total_price_"]')
  await expect(total).toContainText(/[0-9]/)
  const first = await total.innerText()
  await main.locator('select').filter({ has: page.locator('option[value="2"]') }).selectOption('2')
  await expect(total).not.toHaveText(first)
  const second = await total.innerText()
  await main.getByText(ui.region.kanto, { exact: true }).click()
  await expect(total).not.toHaveText(second)
  await expect(main.getByText(pages.payNote, { exact: true })).toBeVisible()
  await expect(main.getByText(pages.refundNote, { exact: true })).toBeVisible()
})

test('全体広告の公開をオフにすると出なくなり、支払は変わらない', { tag: ['@ADS-11'] }, async ({ page }, testInfo) => {
  const advertiser = createUser('adoff')
  const title = `e2e広告 公開 ${Date.now()}`
  const ulid = callAd(`create_ad('${advertiser.username}', '${title}', '${makeImage(testInfo)}')`)
  callAd(`pay_ad('${ulid}')`)
  const paid = callAd(`payment_status('${ulid}')`)
  await openFixtureBlog(page)
  await expect(page.getByRole('main').getByText(title, { exact: true })).toBeVisible()

  await login(page, advertiser.username)
  await page.goto(`/manage/advertise/${ulid}`)
  const main = page.getByRole('main')
  await main.getByText(ui.manage.form.publish, { exact: true }).locator('..').locator('[class*="_toggle_"]').click()
  const saved = page.waitForResponse((res) => res.request().method() === 'PUT' && res.url().includes('/advertise/'))
  await page.getByRole('button', { name: ui.action.save, exact: true }).click()
  expect((await saved).ok()).toBe(true)

  await page.context().clearCookies()
  const global = page.waitForResponse((res) => res.url().includes('/advertise/global'))
  await openFixtureBlog(page)
  const { items } = (await (await global).json()) as { items: { title: string }[] }
  expect(items.map((item) => item.title)).not.toContain(title)
  await expect(page.getByRole('main').getByText(title, { exact: true })).toHaveCount(0)
  expect(callAd(`payment_status('${ulid}')`)).toBe(paid)
})

test('掲載中の全体広告の詳細に、再生・クリック・予算・推移が出る', { tag: ['@ADS-21'] }, async ({ page }, testInfo) => {
  const advertiser = createUser('adreport')
  const image = makeImage(testInfo)
  const title = `e2e広告 掲載中 ${Date.now()}`
  const personal = `e2e広告 個別 ${Date.now()}`
  const pending = `e2e広告 未払い ${Date.now()}`
  const movie = ffmpeg(testInfo.outputPath('advertise.mp4'), ['-f', 'lavfi', '-i', 'color=c=blue:size=640x360:duration=8', '-c:v', 'libx264', '-pix_fmt', 'yuv420p'])
  callAd(`create_ad('${advertiser.username}', '${title}', '${image}', '${movie}')`)
  callAd(`create_ad('${advertiser.username}', '${personal}', '${image}', type='One')`)
  callAd(`create_ad('${advertiser.username}', '${pending}', '${image}', status='Pending')`)

  await login(page, createUser('adclick').username)
  await openFixtureBlog(page)
  const card = page.getByRole('main').locator('[class*="_large_"]').filter({ has: page.getByText(title, { exact: true }) })
  const logged = page.waitForResponse((res) => res.request().method() === 'POST' && res.url().endsWith('/log'))
  const viewed = page.waitForResponse((res) => res.request().method() === 'POST' && res.url().endsWith('/view'))
  const popup = page.waitForEvent('popup')
  await card.getByRole('button', { name: ui.advertise.detail, exact: true }).click()
  await (await popup).close()
  expect((await logged).ok()).toBe(true)
  expect((await viewed).ok()).toBe(true)

  await login(page, advertiser.username)
  const detail = 'a[href$="/report"]'
  for (const name of [personal, pending]) {
    const other = await adRow(page, name)
    await expect(other).toBeVisible()
    await expect(other.locator(detail)).toHaveCount(0)
  }
  const row = await adRow(page, title)
  await expect(row).toBeVisible()
  const headers = await page.getByRole('main').locator('thead tr > *').allInnerTexts()
  const column = headers.findIndex((header) => header.includes(ui.manage.table.click))
  expect(column).toBeGreaterThan(-1)
  await expect(row.getByRole('cell').nth(column)).toHaveText('1')
  await row.locator(detail).click()
  await expect(page).toHaveURL(/\/report$/)
  const main = page.getByRole('main')
  await expect(main.getByText(pages.budget, { exact: true })).toBeVisible()
  await expect(main.getByText(pages.budgetRest, { exact: false }).first()).toBeVisible()
  await expect(main.getByRole('img', { name: `${pages.play}の推移`, exact: true })).toBeVisible()
  const report = await main.innerText()
  expect(report).toContain(`${pages.play}\n0\n`)
  expect(report).toContain(`${pages.click}\n1\n`)
  expect(report).toContain(`${pages.budget}\n${pages.play}\n￥0\n${pages.click}\n￥20\n${pages.budgetRest}\n￥580`)
})

test('条件を満たすチャンネルで広告収益を有効にすると、今日の日付が出る', { tag: ['@ADS-17'] }, async ({ page }) => {
  const user = createUser('adshare')
  makeSeller(user.username)
  callAd(`meet_ad_share_condition('${user.username}')`)
  await login(page, user.username)
  await page.goto('/manage/channel')
  await page.getByRole('main').getByRole('link', { name: user.username }).first().click()
  await expect(page).toHaveURL(/\/manage\/channel\/[0-9A-Z]{26}$/)
  const main = page.getByRole('main')
  await main.getByRole('button', { name: ui.setting.mypage.adShareEnable, exact: true }).click()
  const [year, month, day] = today()
  const enabled = new RegExp(`有効（${year}[^0-9]0?${month}[^0-9]0?${day}`)
  await expect(main.getByText(enabled)).toBeVisible()
  await page.goto('/setting/mypage')
  await expect(page.getByRole('main').getByText(enabled)).toBeVisible()
})

test('広告収益の画面に、月ごとの分配と作品ごとの内訳が出る', { tag: ['@ADS-19', '@ADS-22'] }, async ({ page }) => {
  const user = createUser('adsales')
  makeSeller(user.username)
  callAd(`seed_ad_shares('${user.username}')`)
  await login(page, user.username)
  await page.goto('/manage/purchase')
  const main = page.getByRole('main')
  await main.getByText(ui.setting.mypage.adShare, { exact: true }).click()

  const [year, current] = today()

  const month = (back: number) => {
    const total = year! * 12 + current! - 1 - back
    return `${Math.floor(total / 12)}年${(total % 12) + 1}月`
  }

  const shares = main.getByRole('table').first().locator('tbody tr')
  await expect(shares).toHaveCount(3)

  const expected = [
    [month(0), '￥2,800', '-', ui.manage.adShare.estimated],
    [month(1), '￥1,400', '￥1,900', ui.manage.adShare.transferred],
    [month(2), '￥500', '-', ui.manage.adShare.carriedOver],
  ]

  for (const [row, cells] of expected.entries()) {
    for (const [column, text] of cells.entries()) await expect(shares.nth(row).getByRole('cell').nth(column)).toHaveText(text)
  }

  const works = main.getByRole('table').last().locator('tbody tr')

  const expectWorks = async (rows: string[][]) => {
    await expect(works).toHaveCount(rows.length)
    for (const [row, [title, play, click, amount]] of rows.entries()) {
      const cells = works.nth(row).getByRole('cell')
      await expect(cells.nth(0)).toHaveText(title!)
      await expect(cells.nth(3)).toHaveText(play!)
      await expect(cells.nth(4)).toHaveText(click!)
      await expect(cells.nth(5)).toHaveText(amount!)
    }
  }

  await expectWorks([['e2e作品 多い', '2', '1', '￥2,100'], ['e2e作品 少ない', '1', '0', '￥700']])
  await main.locator('select').filter({ has: page.locator('option', { hasText: month(1) }) }).selectOption({ label: month(1) })
  await expectWorks([['e2e作品 先月', '1', '0', '￥1,400']])
})
