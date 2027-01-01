import { Browser, Locator, Page, expect, test } from '@playwright/test'
import { API_URL } from './env'
import { createUser, login, makeSeller, ui } from './guide'
import { ffmpeg } from './media'

const createChat = async (page: Page, title: string, image: string, price?: string): Promise<string> => {
  await page.goto('/manage/chat/create')
  await page.locator('select[name="categoryUlid"]').selectOption({ index: 1 })
  await page.locator('input[name="title"]').fill(title)
  await page.locator('textarea[name="content"]').fill('UI テストで作った部屋')
  await page.locator('input[type="file"]').setInputFiles(image)
  if (price) {
    await page.getByText(ui.manage.form.sale, { exact: true }).locator('..').locator('[class*="_toggle_"]').click()
    await page.locator('input[name="price"]').fill(price)
  }
  await page.getByRole('button', { name: ui.action.create, exact: true }).click()
  await expect(page).toHaveURL(/\/manage\/chat\/(?!create)[0-9A-Z]{26}$/)
  return page.url().split('/').pop()!
}

const makeImage = (path: string): string => ffmpeg(path, ['-f', 'lavfi', '-i', 'color=c=red:size=640x360', '-frames:v', '1'])

const openUser = async (browser: Browser, prefix: string) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  const user = createUser(prefix)
  await login(page, user.username)
  return { context, page, ...user }
}

const mainOf = (page: Page) => page.locator('[class*="_chat_section_main_"]')
const threadOf = (page: Page) => page.locator('[class*="_chat_section_thread_"]')
const itemsOf = (area: Locator) => area.locator('[class*="_message_item_"]')
const itemOf = (area: Locator, text: string) => itemsOf(area).filter({ has: area.page().getByText(text, { exact: true }) })

const openRoom = async (page: Page, ulid: string): Promise<void> => {
  const opened = page.waitForEvent('websocket', (ws) => ws.url().includes(`/ws/chat/detail/${ulid}`))
  await page.goto(`/media/chat/${ulid}`)
  await opened
  await page.waitForTimeout(1000)
  await expect(mainOf(page).locator('.ProseMirror')).toBeVisible()
}

const send = async (area: Locator, text: string): Promise<void> => {
  const editor = area.locator('footer .ProseMirror')
  await editor.click()
  await editor.pressSequentially(text)
  await editor.press('ControlOrMeta+Enter')
  await expect(editor).toHaveText('')
}

const openThread = async (page: Page, text: string): Promise<void> => {
  const item = itemOf(mainOf(page), text)
  await item.hover()
  await item.getByTitle(ui.message.thread, { exact: true }).click()
  await expect(itemOf(threadOf(page), text)).toBeVisible()
}

const openMenu = async (item: Locator): Promise<void> => {
  await item.hover()
  await item.locator('button[class^="_action_button_"]').click()
}

test('部屋を作り、2人でメッセージを送り合う', { tag: ['@CHT-01', '@CHT-02', '@CHT-03', '@CHT-04'] }, async ({ page, browser }, testInfo) => {
  test.setTimeout(120_000)
  const title = `部屋の確かめ ${Date.now()}`
  await login(page, createUser('chatowner').username)
  const ulid = await createChat(page, title, makeImage(testInfo.outputPath('image.jpg')))
  await page.goto('/manage/chat')
  await expect(page.getByRole('main').getByRole('row').filter({ has: page.getByText(title, { exact: true }) })).toHaveCount(1)

  const other = await openUser(browser, 'chatmember')
  await openRoom(page, ulid)
  await openRoom(other.page, ulid)
  const posted = page.waitForResponse((res) => res.request().method() === 'POST' && res.url().endsWith('/api/media/interaction/message'))
  await send(mainOf(page), 'はじめまして')
  const url = `${API_URL}/api/media/interaction/message/${(await (await posted).json()).ulid}`
  const edited = await other.page.request.put(url, { data: { text: '<p>他人の書き換え</p>' } })
  expect(await edited.json()).toMatchObject({ type: 'FORBIDDEN' })
  const deleted = await other.page.request.delete(url)
  expect(await deleted.json()).toMatchObject({ type: 'FORBIDDEN' })
  await expect(itemOf(mainOf(other.page), 'はじめまして')).toBeVisible()

  await openMenu(itemOf(mainOf(other.page), 'はじめまして'))
  await expect(other.page.getByText(ui.action.copyLink, { exact: true }).filter({ visible: true })).toBeVisible()
  await expect(other.page.getByText(ui.action.edit, { exact: true }).filter({ visible: true })).toHaveCount(0)
  await expect(other.page.getByText(ui.action.delete, { exact: true }).filter({ visible: true })).toHaveCount(0)
  await openRoom(other.page, ulid)

  await openMenu(itemOf(mainOf(page), 'はじめまして'))
  await page.getByText(ui.action.edit, { exact: true }).filter({ visible: true }).click()
  const editor = itemsOf(mainOf(page)).first().locator('.ProseMirror')
  await editor.fill('直した文')
  await itemsOf(mainOf(page)).first().getByRole('button', { name: ui.action.save, exact: true }).click()
  await expect(itemOf(mainOf(page), '直した文')).toBeVisible()
  await expect(itemOf(mainOf(other.page), '直した文')).toBeVisible()

  await openThread(other.page, '直した文')
  await send(threadOf(other.page), '返信の文')
  await expect(itemOf(threadOf(other.page), '返信の文')).toBeVisible()
  await expect(mainOf(page).getByText(ui.message.replyCount.replace('{{count}}', '1'), { exact: true })).toBeVisible()
  await openThread(page, '直した文')
  await expect(itemOf(threadOf(page), '返信の文')).toBeVisible()

  await openMenu(itemOf(mainOf(page), '直した文'))
  await page.getByText(ui.action.delete, { exact: true }).filter({ visible: true }).click()
  await page.getByRole('button', { name: ui.action.delete, exact: true }).filter({ visible: true }).click()
  await expect(itemOf(mainOf(page), '直した文')).toHaveCount(0)
  await expect(itemOf(mainOf(other.page), '直した文')).toHaveCount(0)
  await other.context.close()
})

test('URL がカードになり、参加していない人には中身が出ない', { tag: ['@CHT-08', '@CHT-09', '@CHT-10'] }, async ({ page, context, browser, baseURL }, testInfo) => {
  test.setTimeout(120_000)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const owner = createUser('chatcard')
  makeSeller(owner.username)
  await login(page, owner.username)
  const image = makeImage(testInfo.outputPath('image.jpg'))
  const paid = await createChat(page, '有料の部屋', image, '500')
  const free = await createChat(page, '無料の部屋', image)

  await openRoom(page, paid)
  await send(mainOf(page), '参加者だけの話')
  await openMenu(itemOf(mainOf(page), '参加者だけの話'))
  await page.getByText(ui.action.copyLink, { exact: true }).filter({ visible: true }).click()
  const messageUrl = await page.evaluate(() => navigator.clipboard.readText())
  expect(messageUrl).toContain(`/media/chat/${paid}/message/`)

  await page.goto('/media/blog')
  await page.getByRole('main').getByText('ブログテスト1', { exact: true }).click()
  await expect(page).toHaveURL(/\/media\/blog\/[0-9A-Z]{26}$/)
  const blogUrl = `${baseURL}${new URL(page.url()).pathname}`

  await openRoom(page, free)
  await send(mainOf(page), `${blogUrl} `)
  await send(mainOf(page), `${messageUrl} `)
  await expect(itemsOf(mainOf(page))).toHaveCount(2)
  const work = itemsOf(mainOf(page)).first()
  await expect(work.getByText('ブログテスト1', { exact: true })).toBeVisible()
  await expect(work.getByText(blogUrl)).toHaveCount(0)
  const card = itemsOf(mainOf(page)).last()
  await expect(card.getByText('参加者だけの話', { exact: true })).toBeVisible()
  await expect(card.getByText(messageUrl)).toHaveCount(0)

  const outsider = await openUser(browser, 'chatoutsider')
  const loaded = outsider.page.waitForResponse((res) => res.url().includes('/api/media/interaction/message/link'))
  await openRoom(outsider.page, free)
  const [link] = await (await loaded).json()
  expect(link.text).toBe('')
  expect(link['is_joinable']).toBe(false)
  await expect(itemsOf(mainOf(outsider.page)).last().getByText(ui.message.linkNotJoined, { exact: true })).toBeVisible()
  await expect(outsider.page.getByText('参加者だけの話')).toHaveCount(0)
  await outsider.context.close()
})

test('本文の script は動かない', { tag: ['@CHT-15'] }, async ({ page }, testInfo) => {
  const typed = '<script>window.__xss=1</script>'
  const raw = '<script>window.__xss=2</script><img src="x" onerror="window.__xss=3">'
  await login(page, createUser('chatxss').username)
  const ulid = await createChat(page, 'script の部屋', makeImage(testInfo.outputPath('image.jpg')))
  await openRoom(page, ulid)
  await send(mainOf(page), typed)
  await expect(itemOf(mainOf(page), typed)).toBeVisible()

  await page.route('**/api/media/interaction/message', async (route) => {
    const body = route.request().postData()
    if (route.request().method() !== 'POST' || body === null) return route.fallback()
    await route.continue({ postData: body.replace('差し込む場所', JSON.stringify(raw).slice(1, -1)) })
  })
  const sent = page.waitForResponse((res) => res.request().method() === 'POST' && res.url().endsWith('/api/media/interaction/message'))
  await send(mainOf(page), '差し込む場所')
  expect((await sent).ok()).toBe(true)

  await openRoom(page, ulid)
  await expect(itemsOf(mainOf(page))).toHaveCount(2)
  await expect(mainOf(page).getByText('差し込む場所')).toHaveCount(0)
  await expect(mainOf(page).locator('script, [onerror]')).toHaveCount(0)
  expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined()
})

test('接続が切れても、つながり直して新しいメッセージが届く', async ({ page, browser }, testInfo) => {
  test.setTimeout(120_000)
  await login(page, createUser('chatsender').username)
  const ulid = await createChat(page, '切断の部屋', makeImage(testInfo.outputPath('image.jpg')))
  const other = await openUser(browser, 'chatoffline')
  let isDown = false
  const sockets: { close: () => Promise<void> }[] = []
  await other.page.routeWebSocket(new RegExp(`/ws/chat/detail/${ulid}`), async (socket) => {
    if (isDown) return socket.close()
    socket.connectToServer()
    sockets.push(socket)
  })
  await openRoom(page, ulid)
  await openRoom(other.page, ulid)
  await send(mainOf(page), '切る前')
  await expect(itemOf(mainOf(other.page), '切る前')).toBeVisible()

  isDown = true
  await other.context.setOffline(true)
  await Promise.all(sockets.map((socket) => socket.close()))
  await send(mainOf(page), '切れている間')
  await page.waitForTimeout(2000)
  await expect(itemOf(mainOf(other.page), '切れている間')).toHaveCount(0)

  await other.context.setOffline(false)
  isDown = false
  await expect.poll(() => sockets.length, { timeout: 40_000 }).toBe(2)
  await other.page.waitForTimeout(1000)
  await send(mainOf(page), 'つないだ後')
  await expect(itemOf(mainOf(other.page), 'つないだ後')).toBeVisible()
  await openRoom(other.page, ulid)
  await expect(itemOf(mainOf(other.page), '切れている間')).toBeVisible()
  await other.context.close()
})

test('返信とメンションの知らせが右上に出る', { tag: ['@CHT-17'] }, async ({ page, browser }, testInfo) => {
  test.setTimeout(120_000)
  await login(page, createUser('chatwriter').username)
  const ulid = await createChat(page, '知らせの部屋', makeImage(testInfo.outputPath('image.jpg')))
  const other = await openUser(browser, 'chatreader')
  await openRoom(other.page, ulid)
  await send(mainOf(other.page), '返事がほしい')
  await openRoom(page, ulid)

  const toast = other.page.locator('[class*="_notice_toast_"]')
  const dot = other.page.locator('[class*="_notice_bell_"] [class*="_dot_"]')

  const goHome = async (): Promise<void> => {
    const opened = other.page.waitForEvent('websocket', (ws) => ws.url().includes('/ws/notification'))
    await other.page.goto('/')
    await opened
    await other.page.waitForTimeout(1000)
  }

  await goHome()
  await openThread(page, '返事がほしい')
  await send(threadOf(page), '返事の文')
  await expect(toast).toBeVisible()
  await expect(toast).toContainText('返事の文')
  await expect(dot.first()).toBeVisible()
  await toast.getByRole('button').first().click()
  await expect(other.page).toHaveURL(new RegExp(`/media/chat/${ulid}/thread/`))
  await expect(itemOf(threadOf(other.page), '返事の文')).toBeVisible()

  await goHome()
  const editor = mainOf(page).locator('footer .ProseMirror')
  await editor.click()
  await editor.pressSequentially(`@${other.username}`)
  await expect(page.locator('[class*="_mention_list_"]')).toBeVisible()
  await editor.press('Enter')
  await editor.pressSequentially('呼びかけ')
  await editor.press('ControlOrMeta+Enter')
  await expect(toast).toBeVisible()
  await expect(toast).toContainText('呼びかけ')

  await openRoom(other.page, ulid)
  const received = other.page.waitForResponse((res) => res.url().includes('/api/user/notification'))
  await send(threadOf(page), '開いている間の返事')
  await received
  await expect(mainOf(other.page).getByText(ui.message.replyCount.replace('{{count}}', '2'), { exact: true })).toBeVisible()
  await expect(toast).toHaveCount(0)
  await other.context.close()
})
