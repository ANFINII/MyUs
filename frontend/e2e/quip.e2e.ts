import { Browser, Page, expect, test } from '@playwright/test'
import { API_URL } from './env'
import { createUser, login, ui } from './guide'
import { ffmpeg } from './media'

const dialogOf = (page: Page) => page.getByRole('dialog')
const quipOf = (page: Page, text: string) => page.getByRole('article').filter({ hasText: text })
const editorOf = (page: Page) => dialogOf(page).locator('[contenteditable="true"]')
const submitOf = (page: Page) => dialogOf(page).getByRole('button', { name: ui.quip.submit, exact: true })

const openCreate = async (page: Page): Promise<void> => {
  await page.goto('/quip?tab=new')
  await page.getByRole('main').getByRole('button', { name: ui.quip.submit, exact: true }).click()
  await expect(editorOf(page)).toBeVisible()
}

const post = async (page: Page, text: string): Promise<string> => {
  await openCreate(page)
  await editorOf(page).fill(text)
  const posted = page.waitForResponse((res) => res.request().method() === 'POST' && res.url().endsWith('/api/quip'))
  await submitOf(page).click()
  const { ulid } = await (await posted).json()
  await expect(dialogOf(page)).toHaveCount(0)
  return ulid
}

const makeImage = (path: string): string => ffmpeg(path, ['-f', 'lavfi', '-i', 'color=c=red:size=640x360', '-frames:v', '1'])

const openUser = async (browser: Browser, prefix: string) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  const user = createUser(prefix)
  await login(page, user.username)
  return { context, page, ...user }
}

const openMenu = async (page: Page, text: string): Promise<void> => {
  await quipOf(page, text).locator('button[class^="_action_button_"]').click()
}

const menuItem = (page: Page, label: string) => page.getByText(label, { exact: true }).filter({ visible: true })

const reply = async (page: Page, text: string, body: string): Promise<string> => {
  await quipOf(page, text).getByRole('button', { name: ui.quip.reply.submit, exact: true }).click()
  await editorOf(page).fill(body)
  const posted = page.waitForResponse((res) => res.request().method() === 'POST' && res.url().endsWith('/api/quip'))
  await dialogOf(page).getByRole('button', { name: ui.quip.reply.submit, exact: true }).click()
  const { ulid } = await (await posted).json()
  await expect(dialogOf(page)).toHaveCount(0)
  return ulid
}

test('画像だけで発信できて、空では送れない', { tag: ['@QIP-02'] }, async ({ page }, testInfo) => {
  const user = createUser('quipimage')
  await login(page, user.username)
  await openCreate(page)
  await expect(submitOf(page)).toBeDisabled()
  await dialogOf(page).locator('input[type="file"]').setInputFiles(makeImage(testInfo.outputPath('image.jpg')))
  await submitOf(page).click()
  await expect(dialogOf(page)).toHaveCount(0)
  const mine = page.getByRole('article').filter({ has: page.getByText(user.username, { exact: true }) })
  await expect.poll(() => mine.locator('[class*="_images_"] img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
})

test('300文字までは送れて、301文字は送れない', { tag: ['@QIP-03'] }, async ({ page }) => {
  const long = `${Date.now()}`.padEnd(300, 'あ')
  await login(page, createUser('quiplong').username)
  await openCreate(page)
  await editorOf(page).fill(`${long}い`)
  await expect(submitOf(page)).toBeDisabled()
  await editorOf(page).fill(long)
  await expect(submitOf(page)).toBeEnabled()
  await submitOf(page).click()
  await expect(quipOf(page, long)).toBeVisible()
})

test('編集すると「編集済み」と出て、画像は変えられない', { tag: ['@QIP-09'] }, async ({ page }, testInfo) => {
  const text = `編集する前 ${Date.now()}`
  const edited = `編集した後 ${Date.now()}`
  await login(page, createUser('quipedit').username)
  await openCreate(page)
  await editorOf(page).fill(text)
  await dialogOf(page).locator('input[type="file"]').setInputFiles(makeImage(testInfo.outputPath('image.jpg')))
  await submitOf(page).click()
  await expect(quipOf(page, text)).toBeVisible()

  await openMenu(page, text)
  await menuItem(page, ui.action.edit).click()
  await expect(editorOf(page)).toBeVisible()
  await expect(dialogOf(page).locator('input[type="file"], select')).toHaveCount(0)
  await editorOf(page).fill(edited)
  await dialogOf(page).getByRole('button', { name: ui.action.save, exact: true }).click()
  await expect(dialogOf(page)).toHaveCount(0)
  await page.reload()
  await expect(quipOf(page, edited).getByText(ui.quip.edited, { exact: true })).toBeVisible()
  await expect(quipOf(page, edited).locator('[class*="_images_"] img')).toHaveCount(1)
})

test('本文の script は動かない', { tag: ['@QIP-17'] }, async ({ page }) => {
  const text = `<script>window.__xss=1</script><img src="x" onerror="window.__xss=2"> ${Date.now()}`
  await login(page, createUser('quipxss').username)
  const ulid = await post(page, text)
  await page.goto(`/quip/${ulid}`)
  await expect(quipOf(page, text)).toBeVisible()
  await expect(page.getByRole('article').locator('script, [onerror]')).toHaveCount(0)
  expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined()
})

test('返信すると相手に通知が届き、自分の Quip の返信は消せる', { tag: ['@QIP-18', '@QIP-19'] }, async ({ page, browser }) => {
  test.setTimeout(120_000)
  const text = `返信される ${Date.now()}`
  const body = `返信の本文 ${Date.now()}`
  const owner = createUser('quipowner')
  await login(page, owner.username)
  const ulid = await post(page, text)

  const other = await openUser(browser, 'quipreply')
  await other.page.goto('/quip?tab=new')
  const replyUlid = await reply(other.page, text, body)
  await expect(quipOf(other.page, text).getByRole('button', { name: ui.quip.reply.submit, exact: true }).locator('..')).toContainText('1')

  await page.goto('/')
  await page.locator('header [class*="_notice_bell_"]').click()
  const notice = ui.noticeMenu.reply.replace('{{nickname}}', other.username).replace('{{text}}', body)
  await page.getByTitle(notice, { exact: true }).click()
  await expect(page).toHaveURL(/\/quip\/[0-9A-Z]{26}/)
  await expect(quipOf(page, text)).toBeVisible()
  await expect(quipOf(page, body)).toBeVisible()

  const third = await openUser(browser, 'quipthird')
  await third.page.goto(`/quip/${ulid}`)
  await openMenu(third.page, body)
  await expect(menuItem(third.page, ui.action.copyLink)).toBeVisible()
  await expect(menuItem(third.page, ui.action.delete)).toHaveCount(0)
  const denied = await third.page.request.delete(`${API_URL}/api/quip/${replyUlid}`)
  expect(await denied.json()).toMatchObject({ type: 'FORBIDDEN' })

  await page.goto(`/quip/${ulid}`)
  await openMenu(page, body)
  await menuItem(page, ui.action.delete).click()
  await dialogOf(page).getByRole('button', { name: ui.action.delete, exact: true }).click()
  await expect(quipOf(page, body)).toHaveCount(0)
  await page.reload()
  await expect(quipOf(page, text)).toBeVisible()
  await expect(quipOf(page, body)).toHaveCount(0)
  await other.context.close()
  await third.context.close()
})

test('リポストはフォロワーのタイムラインに名前を付けて出て、自分の Quip はできない', { tag: ['@QIP-11'] }, async ({ page, browser }) => {
  test.setTimeout(120_000)
  const text = `リポストされる ${Date.now()}`
  await login(page, createUser('quipauthor').username)
  await post(page, text)
  await expect(quipOf(page, text).getByRole('button', { name: ui.quip.repost.add, exact: true })).toBeDisabled()

  const reposter = await openUser(browser, 'quipreposter')
  await reposter.page.goto('/setting/mypage')
  await reposter.page.getByRole('button', { name: ui.setting.mypage.userpage, exact: true }).click()
  await expect(reposter.page).toHaveURL(/\/userpage\//)
  const userpage = new URL(reposter.page.url()).pathname

  const follower = await openUser(browser, 'quipfollower')
  await follower.page.goto(userpage)
  await follower.page.getByRole('main').getByRole('button', { name: ui.follow.follow, exact: true }).click()
  await expect(follower.page.getByRole('main').getByRole('button', { name: ui.follow.followed, exact: true })).toBeVisible()

  await reposter.page.goto('/quip?tab=new')
  await quipOf(reposter.page, text).getByRole('button', { name: ui.quip.repost.add, exact: true }).click()
  await expect(reposter.page.getByText(ui.quip.repost.added, { exact: true })).toBeVisible()

  await follower.page.goto('/quip?tab=follow')
  const box = quipOf(follower.page, text).locator('[class*="_repost_box_"]')
  await expect(box).toContainText(text)
  await expect(quipOf(follower.page, text)).toContainText(ui.quip.reposted.replace('{{nickname}}', reposter.username))
  await reposter.context.close()
  await follower.context.close()
})
