import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { Page, expect, test } from '@playwright/test'
import { createUser, login, makeSeller, runBackend, ui } from './guide'
import { encodeAll, ffmpeg } from './media'
import { makeAudio, postAudio } from './post-audio'
import { createChat } from './post-chat'
import { fillComic, submitComic } from './post-comic'
import { fillBlog } from './post-paid-blog'
import { fillPicture, makePictureImage, submitPicture } from './post-picture'
import { FREE, PAID, buyButton, expire, expectToast, makeImage, openUser, pay, postPaidBlog, productOf, refund, saleToggle } from './purchase'

const expectLocked = async (page: Page): Promise<void> => {
  await expect(page.getByRole('main').getByText(FREE)).toBeVisible()
  await expect(page.getByRole('main').getByText(PAID)).toHaveCount(0)
  await expect(page.getByText(ui.media.blog.paywallTitle, { exact: true })).toBeVisible()
}

const salesRow = async (page: Page, title: string) => {
  await page.goto('/manage/purchase')
  await page.getByRole('main').getByText(ui.manage.purchaseTab.sale, { exact: true }).click()
  return page.getByRole('main').getByRole('row').filter({ has: page.getByText(title, { exact: true }) })
}

const amounts = (unit: number, count: number, ...totals: number[]): RegExp[] => {
  const yen = (value: number): RegExp => new RegExp(`^[￥¥]${value}$`)
  return [yen(unit), new RegExp(`^${count}$`), ...totals.map(yen)]
}

const salesRows = async (page: Page, path: string): Promise<string[][]> => {
  await page.goto('/manage/purchase')
  await page.getByRole('main').getByText(ui.manage.purchaseTab.sale, { exact: true }).click()
  const downloading = page.waitForEvent('download')
  await page.getByRole('main').getByRole('button', { name: ui.manage.salesCsv.download, exact: true }).click()
  await (await downloading).saveAs(path)
  return readFileSync(path, 'utf8').trim().split(/\r?\n/).slice(1).map((line) => line.split(',').map((cell) => cell.replace(/^"|"$/g, '')))
}

test('300円の有料の記事を公開でき、Standard は 5,000 円を超える値段を付けられない', { tag: ['@PAY-01'] }, async ({ page }, testInfo) => {
  test.setTimeout(120_000)
  const seller = createUser('payprice')
  makeSeller(seller.username)
  await login(page, seller.username)
  await postPaidBlog(page, '値段の確かめ', makeImage(testInfo.outputPath('image.jpg')))

  await page.goto(page.url())
  await expect(page.locator('input[name="price"]')).toHaveValue('300')

  await page.locator('input[name="price"]').fill('5010')
  await page.getByRole('button', { name: ui.action.save, exact: true }).click()
  await expectToast(page, ui.error.highPricePlanRequired)
  await page.locator('input[name="price"]').fill('5001')
  await page.getByRole('button', { name: ui.action.save, exact: true }).click()
  await expectToast(page, ui.error.priceUnit)
  await page.locator('input[name="price"]').fill('5000')
  const saved = page.waitForResponse((res) => res.request().method() === 'PUT')
  await page.getByRole('button', { name: ui.action.save, exact: true }).click()
  expect((await saved).ok()).toBe(true)
})

test('Free のユーザーは値段を付けられない', { tag: ['@PAY-23'] }, async ({ page }, testInfo) => {
  await login(page, createUser('payfree').username)
  await fillBlog(page, 'Free の確かめ', makeImage(testInfo.outputPath('image.jpg')))
  await expect(page.getByText(ui.manage.form.salePlanHint, { exact: true })).toBeVisible()
  await saleToggle(page).click({ force: true })
  await expect(page.locator('input[name="price"]')).toHaveCount(0)
})

test('有料の記事を買うと読み込み直さずに読め、購入と販売の画面に出て、返金すると読めなくなる', { tag: ['@PAY-02', '@PAY-04', '@PAY-06', '@PAY-07', '@PAY-08', '@PAY-09', '@PAY-10', '@PAY-21', '@PAY-22', '@PAY-25'] }, async ({ browser }, testInfo) => {
  test.setTimeout(240_000)
  const title = `販売の確かめ ${Date.now()}`
  const seller = await openUser(browser, 'paysell', true)
  const buyer = await openUser(browser, 'paybuy')
  const other = await openUser(browser, 'payother')
  const image = makeImage(testInfo.outputPath('image.jpg'))
  const ulid = await postPaidBlog(seller.page, title, image, '300', image)
  const path = `/media/blog/${ulid}`

  await seller.page.goto(path)
  await expect(seller.page.getByRole('main').getByText(PAID)).toBeVisible()
  await expect(buyButton(seller.page)).toHaveCount(0)

  const product = await productOf(buyer.page, path)
  await expectLocked(buyer.page)
  await expect(buyer.page.getByRole('main').locator('[class*="_fade_"]')).toHaveCount(1)
  await buyButton(buyer.page).click()
  const dialog = buyer.page.getByRole('dialog')
  await expect(dialog.getByText(ui.media.blog.paidRest.replace('{{text}}', `${PAID.length}`).replace('{{count}}', '1'), { exact: true })).toBeVisible()
  await expect(dialog.getByText(/[￥¥]300/)).toContainText(ui.membership.tax)
  await expect(dialog.getByText(ui.purchase.read.note, { exact: true })).toBeVisible()
  await expect(dialog.getByText(ui.purchase.contentNotice.split('\n')[0]!)).toBeVisible()
  await expect(dialog.getByRole('link', { name: ui.menu.commerce.title, exact: true })).toHaveAttribute('href', '/menu/commerce')

  const stale = await buyer.context.newPage()
  await stale.goto(path)
  await buyButton(stale).click()

  await buyer.page.goto(`${path}?paid=${product}`)
  await expect(buyer.page.getByRole('main').getByText(ui.purchase.reflecting, { exact: true })).toBeVisible()
  await buyer.page.evaluate(() => Object.assign(window, { __kept: true }))
  pay(buyer.username, 'blog', ulid)
  await expect(buyer.page.getByRole('main').getByText(PAID)).toBeVisible({ timeout: 20_000 })
  await expect(buyer.page.getByRole('main').getByText(ui.media.blog.rest, { exact: true })).toBeVisible()
  expect(await buyer.page.evaluate(() => (window as unknown as { __kept?: boolean }).__kept)).toBe(true)

  await stale.getByRole('dialog').getByRole('button', { name: ui.action.purchase, exact: true }).click()
  await expectToast(stale, ui.error.purchased)
  await stale.close()

  await buyer.page.goto('/manage/purchase')
  await expect(buyer.page.getByRole('main').getByRole('row').filter({ has: buyer.page.getByText(title, { exact: true }) })).toHaveCount(1)

  pay(other.username, 'blog', ulid)
  const row = await salesRow(seller.page, title)
  await expect(row.getByRole('cell')).toContainText(amounts(300, 2, 600, 102, 498))

  await seller.page.goto('/manage/blog')
  await seller.page.getByRole('main').getByRole('row').filter({ has: seller.page.getByText(title, { exact: true }) }).getByRole('checkbox').check()
  await seller.page.getByRole('button', { name: ui.manage.header.delete, exact: true }).click()
  await seller.page.getByRole('button', { name: ui.manage.header.delete, exact: true }).last().click()
  await expectToast(seller.page, ui.error.deletePurchased)
  await seller.page.goto(path)
  await expect(seller.page.getByRole('main').getByText(PAID)).toBeVisible()

  await seller.page.goto(`/manage/blog/${ulid}`)
  await saleToggle(seller.page).click()
  await seller.page.getByRole('button', { name: ui.action.save, exact: true }).click()
  await seller.page.getByRole('dialog').getByRole('button', { name: ui.modal.saleOff.save, exact: true }).click()
  await expectToast(seller.page, ui.error.saleStopPurchased)
  await other.page.goto(path)
  await expect(other.page.getByRole('main').getByText(PAID)).toBeVisible()

  refund(buyer.username, ulid)
  await buyer.page.goto(path)
  await expectLocked(buyer.page)
  await expect((await salesRow(seller.page, title)).getByRole('cell')).toContainText(amounts(300, 1, 300, 51, 249))

  const rows = await salesRows(seller.page, testInfo.outputPath('sales.csv'))
  const money = rows.map((cells) => cells.slice(-4, -1).map(Number))
  expect(rows.filter((cells) => cells.includes(ui.manage.salesCsv.sale))).toHaveLength(2)
  expect(rows.filter((cells) => cells.includes(ui.manage.salesCsv.refund))).toHaveLength(1)
  expect([0, 1, 2].map((i) => money.reduce((sum, cells) => sum + cells[i]!, 0))).toEqual([300, 51, 249])
})

const sell = async (page: Page, price: string): Promise<void> => {
  await saleToggle(page).click()
  await page.locator('input[name="price"]').fill(price)
}

const zipNames = (path: string): string[] => execFileSync('unzip', ['-Z1', path], { encoding: 'utf8' }).trim().split('\n')

const buy = async (page: Page, username: string, kind: string, ulid: string): Promise<void> => {
  await page.getByRole('main').getByRole('button', { name: ui.action.purchase, exact: true }).click()
  await expect(page.getByRole('dialog').getByText(/[￥¥](300|500)/)).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: ui.action.cancel, exact: true }).click()
  pay(username, kind, ulid)
  await page.reload()
}

test('漫画は買う前は試し読みだけ読め、買うと全ページ読める', { tag: ['@PAY-11'] }, async ({ browser }, testInfo) => {
  test.setTimeout(180_000)
  const seller = await openUser(browser, 'paycomic', true)
  const buyer = await openUser(browser, 'paycomicbuy')
  await fillComic(seller.page, testInfo, `漫画の販売 ${Date.now()}`)
  await sell(seller.page, '300')
  await seller.page.locator('input[name="freePages"]').fill('2')
  const ulid = await submitComic(seller.page)
  const counter = buyer.page.getByRole('main').locator('[class*="_viewer_"] [class*="_counter_"]')

  await buyer.page.goto(`/media/comic/${ulid}`)
  await expect(counter).toHaveText(/^1\s*\/\s*3$/)
  await buy(buyer.page, buyer.username, 'comic', ulid)
  await expect(counter).toHaveText(/^1\s*\/\s*6$/)
  await expect(buyButton(buyer.page)).toHaveCount(0)
})

test('画像の原寸を買うと、全部の画像をまとめてダウンロードできる', { tag: ['@PAY-12'] }, async ({ browser }, testInfo) => {
  test.setTimeout(180_000)
  const seller = await openUser(browser, 'paypicture', true)
  const buyer = await openUser(browser, 'paypicturebuy')
  await fillPicture(seller.page, testInfo, `画像の販売 ${Date.now()}`, ['red', 'green', 'blue'].map((color) => makePictureImage(testInfo, color, color)))
  await sell(seller.page, '300')
  const ulid = await submitPicture(seller.page)
  const download = buyer.page.getByRole('main').getByRole('button', { name: ui.action.download, exact: true })

  await buyer.page.goto(`/media/picture/${ulid}`)
  await expect(buyButton(buyer.page)).toBeVisible()
  await expect(download).toHaveCount(0)
  await buy(buyer.page, buyer.username, 'picture', ulid)
  const downloading = buyer.page.waitForEvent('download')
  await download.click()
  const zip = testInfo.outputPath('original.zip')
  await (await downloading).saveAs(zip)
  expect(zipNames(zip)).toHaveLength(3)
})

test('ハイレゾを買うと聴けてダウンロードでき、返金するとどちらもできなくなる', { tag: ['@PAY-13'] }, async ({ browser }, testInfo) => {
  test.setTimeout(240_000)
  const title = `ハイレゾの販売 ${Date.now()}`
  const seller = await openUser(browser, 'payhires', true)
  const buyer = await openUser(browser, 'payhiresbuy')
  const flac = ffmpeg(testInfo.outputPath('hires.flac'), ['-f', 'lavfi', '-i', 'sine=duration=20:sample_rate=48000', '-ac', '2', '-sample_fmt', 's32', '-bits_per_raw_sample', '24', '-c:a', 'flac'])

  const ulid = await postAudio(seller.page, testInfo, title, makeAudio(testInfo, 'song.mp3', 20), '', async () => {
    await saleToggle(seller.page).click()
    await seller.page.locator('input[type="file"][accept^=".flac"]').setInputFiles(flac)
    await seller.page.locator('input[name="price"]').fill('300')
  })

  encodeAll()

  const { page } = buyer
  const hires = page.getByRole('main').getByRole('button', { name: ui.player.hires, exact: true })
  const original = page.getByRole('main').getByRole('button', { name: ui.media.audio.hiresTitle, exact: true })

  const format = async (): Promise<string> => {
    const source = await page.locator('audio').evaluate((audio: HTMLAudioElement) => audio.currentSrc)
    return (await (await page.request.get(source)).body()).subarray(0, 4).toString('latin1')
  }

  const play = async (): Promise<void> => {
    await page.getByRole('main').getByRole('button', { name: ui.player.play, exact: true }).click()
    await expect.poll(() => page.locator('audio').evaluate((audio: HTMLAudioElement) => audio.currentTime), { timeout: 15_000 }).toBeGreaterThan(0.5)
  }

  await page.goto(`/media/audio/${ulid}`)
  await expect(hires).toBeDisabled()
  await expect(original).toHaveCount(0)
  await buy(page, buyer.username, 'audio', ulid)
  await play()
  await expect.poll(format).toBe('fLaC')
  await hires.first().click()
  await expect.poll(format).not.toBe('fLaC')
  const mini = page.getByRole('button', { name: ui.player.hires, exact: true })
  await expect(mini).toHaveCount(2)
  await mini.last().click()
  await expect.poll(format).toBe('fLaC')

  await original.click()
  const downloading = page.waitForEvent('download')
  await page.getByRole('dialog').getByRole('button', { name: ui.action.download, exact: true }).click()
  const file = await downloading
  expect(file.suggestedFilename()).toBe(`${title}.zip`)
  const zip = testInfo.outputPath('hires.zip')
  await file.saveAs(zip)
  expect(zipNames(zip).map((name) => name.split('.').pop()).sort()).toEqual(['flac', 'jpg'])

  refund(buyer.username, ulid)
  await page.goto(`/media/audio/${ulid}`)
  await expect(hires).toBeDisabled()
  await expect(original).toHaveCount(0)
})

test('有料チャットは、買った人と投稿した人だけが参加できる', { tag: ['@PAY-16', '@PAY-18'] }, async ({ browser }, testInfo) => {
  test.setTimeout(240_000)
  const image = ffmpeg(testInfo.outputPath('chat.jpg'), ['-f', 'lavfi', '-i', 'color=c=red:size=640x360', '-frames:v', '1'])
  const title = `有料の部屋の販売 ${Date.now()}`
  const seller = await openUser(browser, 'paychat', true)
  const buyer = await openUser(browser, 'paychatbuy')
  const other = await openUser(browser, 'paychatother')

  const capped = await createChat(seller.page, `上限の確かめ ${Date.now()}`, image, '10000')
  await seller.page.goto(`/manage/chat/${capped}`)
  await expect(seller.page.locator('input[name="price"]')).toHaveValue('10000')
  await seller.page.locator('input[name="price"]').fill('10010')
  await seller.page.getByRole('button', { name: ui.action.save, exact: true }).click()
  await expectToast(seller.page, ui.error.highPricePlanRequired)

  await seller.page.locator('input[name="price"]').fill('300')
  await seller.page.getByRole('button', { name: ui.action.save, exact: true }).click()
  await expectToast(seller.page, ui.error.chatPriceRange)

  const ulid = await createChat(seller.page, title, image, '500')
  const limited = await createChat(seller.page, `期限のある部屋 ${Date.now()}`, image, '500')
  const endsOn = runBackend(`from datetime import timedelta\nfrom django.utils import timezone\nfrom myus.db.models.media import Chat\nday = timezone.localdate() + timedelta(days=60)\nChat.objects.filter(ulid='${limited}').update(ends_on=day, sale_ends_on=day - timedelta(days=30))\nprint(day.isoformat())`).trim().split('\n').at(-1)!

  const editor = (page: Page) => page.locator('[class*="_chat_section_main_"] .ProseMirror')
  const message = (page: Page) => page.locator('[class*="_chat_section_main_"] [class*="_message_item_"]').getByText(text, { exact: true })
  const text = '投稿した人のメッセージ'
  await seller.page.goto(`/media/chat/${ulid}`)
  await editor(seller.page).click()
  await editor(seller.page).pressSequentially(text)
  await editor(seller.page).press('ControlOrMeta+Enter')
  await expect(message(seller.page)).toBeVisible()

  const expectOut = async (page: Page): Promise<void> => {
    await page.goto(`/media/chat/${ulid}`)
    await expect(page.getByText(ui.media.chat.paywallTitle, { exact: true })).toBeVisible()
    await expect(page.getByText(text, { exact: true })).toHaveCount(0)
    await expect(editor(page)).toHaveCount(0)
  }

  await expectOut(buyer.page)
  await buy(buyer.page, buyer.username, 'chat', ulid)
  await expect(message(buyer.page)).toBeVisible()
  const reply = '買った人のメッセージ'
  await editor(buyer.page).click()
  await editor(buyer.page).pressSequentially(reply)
  await editor(buyer.page).press('ControlOrMeta+Enter')
  await expect(editor(buyer.page)).toHaveText('')
  await expect(seller.page.getByText(reply, { exact: true }).first()).toBeVisible()
  await expectOut(other.page)

  pay(buyer.username, 'chat', limited)
  await buyer.page.goto(`/media/chat/${limited}`)
  await expect(editor(buyer.page)).toBeVisible()
  const expiry = runBackend(`from datetime import timedelta\nfrom django.utils import timezone\nfrom myus.db.models.payment import Purchase\nfor t in Purchase.objects.filter(user__username='${buyer.username}').order_by('id'):\n    last = timezone.localtime(t.expires_at - timedelta(seconds=1)).date()\n    print(round((t.expires_at - t.created_at).total_seconds() / 86400), last.isoformat())`).trim().split('\n').slice(-2).map((line) => line.split(' '))
  expect(Number(expiry[0]![0])).toBe(30)
  expect(expiry[1]![1]).toBe(endsOn)

  expire(buyer.username, 'chat', ulid)
  await expectOut(buyer.page)
})
