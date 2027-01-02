import { Browser, Locator, Page, expect, test } from '@playwright/test'
import { API_URL } from './env'
import { createUser, login, ui } from './guide'
import { ffmpeg } from './media'

const openUser = async (browser: Browser, prefix: string) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  const user = createUser(prefix)
  await login(page, user.username)
  return { context, page, ...user }
}

const openUserpage = async (page: Page): Promise<string> => {
  await page.goto('/setting/mypage')
  await page.getByRole('button', { name: ui.setting.mypage.userpage, exact: true }).click()
  await expect(page).toHaveURL(/\/userpage\//)
  return new URL(page.url()).pathname
}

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

const openNotice = async (page: Page): Promise<void> => {
  await page.goto('/setting/mypage')
  const loaded = page.waitForResponse((res) => res.url().includes('/notification') && res.request().method() === 'GET')
  await page.locator('header [class*="_notice_bell_"]').click()
  await loaded
}

const noticeText = (template: string, values: Record<string, string>): string => Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), template)

const buttonOf = (page: Page, name: string) => page.getByRole('main').getByRole('button', { name, exact: true })

test('フォローとチャンネル登録をして、投稿の通知を受け取る', { tag: ['@SOC-01', '@SOC-02', '@SOC-03', '@SOC-04', '@SOC-05'] }, async ({ page, browser }, testInfo) => {
  test.setTimeout(150_000)
  const owner = createUser('socowner')
  await login(page, owner.username)
  const userpage = await openUserpage(page)
  const fan = await openUser(browser, 'socfan')
  const followers = (count: number) => fan.page.getByText(noticeText(ui.media.userpage.follower, { count: String(count) }), { exact: true })
  const subscribers = (count: number) => fan.page.getByText(noticeText(ui.media.userpage.subscriber, { count: String(count) }), { exact: true })

  await fan.page.goto(userpage)
  await expect(followers(0)).toBeVisible()
  await buttonOf(fan.page, ui.follow.follow).click()
  await expect(buttonOf(fan.page, ui.follow.followed)).toBeVisible()
  await expect(followers(1)).toBeVisible()
  await openNotice(page)
  await expect(page.getByTitle(noticeText(ui.noticeMenu.follow, { nickname: fan.username }), { exact: true })).toBeVisible()

  await fan.page.goto('/setting/notification/edit')
  const toggle = fan.page.getByRole('main').getByRole('row').filter({ hasText: ui.setting.notification.item.replace('{{name}}', 'Blog') }).locator('[class*="_toggle_"]')
  await toggle.click()
  await expect(toggle).toHaveClass(/_active_/)
  await fan.page.getByRole('button', { name: ui.action.save, exact: true }).click()
  await expect(fan.page).toHaveURL(/\/setting\/notification$/)

  const title = `通知の記事 ${Date.now()}`
  await postBlog(page, title, makeImage(testInfo.outputPath('image.jpg')))
  await openNotice(fan.page)
  await expect(fan.page.getByTitle(noticeText(ui.noticeMenu.post, { nickname: owner.username, title }), { exact: true })).toBeVisible()

  await fan.page.goto(userpage)
  await buttonOf(fan.page, ui.follow.followed).click()
  await fan.page.getByRole('dialog').getByRole('button', { name: ui.modal.followRemove.action, exact: true }).click()
  await expect(buttonOf(fan.page, ui.follow.follow)).toBeVisible()
  await fan.page.reload()
  await expect(followers(0)).toBeVisible()

  await expect(subscribers(0)).toBeVisible()
  const subscribed = fan.page.waitForResponse((res) => res.request().method() === 'POST' && res.url().endsWith('/api/channel/subscribe'))
  await buttonOf(fan.page, ui.subscribe.subscribe).click()
  const request = (await subscribed).request().postDataJSON()
  await expect(subscribers(1)).toBeVisible()
  await fan.page.reload()
  await expect(subscribers(1)).toBeVisible()
  await buttonOf(fan.page, ui.subscribe.subscribed).click()
  await fan.page.getByRole('dialog').getByRole('button', { name: ui.modal.subscribeRemove.action, exact: true }).click()
  await expect(buttonOf(fan.page, ui.subscribe.subscribe)).toBeVisible()
  await fan.page.reload()
  await expect(subscribers(0)).toBeVisible()

  await page.goto(userpage)
  await expect(buttonOf(page, ui.subscribe.subscribe)).toBeDisabled()
  const denied = await page.request.post(`${API_URL}/api/channel/subscribe`, { data: request })
  expect(await denied.json()).toMatchObject({ message: 'error.subscribeOwner' })
  await fan.context.close()
})

const commentOf = (page: Page, text: string): Locator => page.locator('[class*="_comment_info_"]').filter({ has: page.getByText(text, { exact: true }) }).locator('xpath=../..')
const likeOf = (area: Locator) => area.locator('div[class^="_count_"]').filter({ has: area.page().locator('button') }).first()

const comment = async (page: Page, text: string): Promise<string> => {
  await page.getByTitle(ui.comment.write, { exact: true }).click()
  await page.getByPlaceholder(ui.comment.placeholder, { exact: true }).fill(text)
  const posted = page.waitForResponse((res) => res.request().method() === 'POST' && res.url().endsWith('/api/media/interaction/comment'))
  await buttonOf(page, ui.comment.submit).click()
  const { ulid } = await (await posted).json()
  await expect(commentOf(page, text)).toBeVisible()
  return ulid
}

const openMenu = async (item: Locator): Promise<void> => {
  await item.locator('button[class^="_action_button_"]').click()
}

const menuOf = (page: Page, name: string): Locator => page.getByRole('main').locator('[class*="_action_list_"]').getByRole('button', { name, exact: true })

const toggleLike = async (area: Locator): Promise<void> => {
  const like = likeOf(area)
  await expect(like).toHaveText('0')
  await like.getByRole('button').click()
  await expect(like).toHaveText('1')
  await area.page().reload()
  await expect(like).toHaveText('1')
  await like.getByRole('button').click()
  await expect(like).toHaveText('0')
  await area.page().reload()
  await expect(like).toHaveText('0')
}

test('コメントに返信して、編集と削除といいねをする', { tag: ['@SOC-06', '@SOC-07', '@SOC-08'] }, async ({ page, browser }, testInfo) => {
  test.setTimeout(150_000)
  const owner = createUser('cmtowner')
  await login(page, owner.username)
  const ulid = await postBlog(page, `コメントの記事 ${Date.now()}`, makeImage(testInfo.outputPath('image.jpg')))
  const fan = await openUser(browser, 'cmtfan')
  await fan.page.goto(`/media/blog/${ulid}`)
  const commentUlid = await comment(fan.page, '最初のコメント')

  await page.goto(`/media/blog/${ulid}`)
  const target = commentOf(page, '最初のコメント')
  await target.getByText(ui.action.reply, { exact: true }).click()
  await target.getByPlaceholder(ui.comment.placeholder, { exact: true }).fill('返事のコメント')
  await target.getByRole('button', { name: ui.action.reply, exact: true }).last().click()
  await expect(target.getByText(noticeText(ui.comment.replys, { count: '1' }), { exact: true })).toBeVisible()
  await openNotice(fan.page)
  await expect(fan.page.getByTitle(noticeText(ui.noticeMenu.reply, { nickname: owner.username, text: '返事のコメント' }), { exact: true })).toBeVisible()

  await page.goto(`/media/blog/${ulid}`)
  await openMenu(commentOf(page, '最初のコメント'))
  await expect(menuOf(page, ui.comment.pin)).toBeVisible()
  await expect(menuOf(page, ui.action.edit)).toHaveCount(0)
  await expect(menuOf(page, ui.action.delete)).toHaveCount(0)
  const url = `${API_URL}/api/media/interaction/comment/${commentUlid}`
  const edited = await page.request.put(url, { data: { text: '他人の書き換え' } })
  expect(await edited.json()).toMatchObject({ message: 'error.commentUpdateFailed' })
  const deleted = await page.request.delete(url)
  expect(await deleted.json()).toMatchObject({ message: 'error.commentDeleteFailed' })

  await toggleLike(page.getByRole('main').locator('[class*="_media_detail_left_"] > section').first())
  await toggleLike(commentOf(page, '最初のコメント'))

  await fan.page.goto(`/media/blog/${ulid}`)
  await openMenu(commentOf(fan.page, '最初のコメント'))
  await fan.page.getByText(ui.action.edit, { exact: true }).filter({ visible: true }).click()
  await fan.page.getByRole('main').locator('textarea:focus').fill('直したコメント')
  await buttonOf(fan.page, ui.action.update).click()
  await expect(commentOf(fan.page, '直したコメント')).toBeVisible()
  await fan.page.reload()
  await openMenu(commentOf(fan.page, '直したコメント'))
  await fan.page.getByText(ui.action.delete, { exact: true }).filter({ visible: true }).click()
  await fan.page.getByRole('dialog').getByRole('button', { name: ui.action.delete, exact: true }).click()
  await expect(commentOf(fan.page, '直したコメント')).toHaveCount(0)
  await fan.page.reload()
  await expect(fan.page.getByRole('main').getByText(noticeText(ui.comment.count, { count: '0' }), { exact: true })).toBeVisible()
  await fan.context.close()
})

test('作品の持ち主だけが、コメントを1件だけ固定する', { tag: '@SOC-24' }, async ({ page, browser }, testInfo) => {
  test.setTimeout(150_000)
  const owner = createUser('pinowner')
  await login(page, owner.username)
  const ulid = await postBlog(page, `固定の記事 ${Date.now()}`, makeImage(testInfo.outputPath('image.jpg')))
  const fan = await openUser(browser, 'pinfan')
  await fan.page.goto(`/media/blog/${ulid}`)
  const firstUlid = await comment(fan.page, '1件目のコメント')
  await fan.page.reload()
  await comment(fan.page, '2件目のコメント')
  await fan.page.reload()
  await comment(fan.page, '3件目のコメント')
  const texts = (target: Page) => target.locator('[class*="_comment_info_"] p')
  const label = (target: Page) => target.getByRole('main').getByText(ui.comment.pinned, { exact: true })

  await page.goto(`/media/blog/${ulid}`)
  await expect(texts(page)).toHaveText(['3件目のコメント', '2件目のコメント', '1件目のコメント'])
  await openMenu(commentOf(page, '1件目のコメント'))
  await menuOf(page, ui.comment.pin).click()
  await expect(texts(page)).toHaveText(['1件目のコメント', '3件目のコメント', '2件目のコメント'])
  await openMenu(commentOf(page, '2件目のコメント'))
  await menuOf(page, ui.comment.pin).click()
  await expect(texts(page)).toHaveText(['2件目のコメント', '3件目のコメント', '1件目のコメント'])
  await expect(label(page)).toHaveCount(1)

  await fan.page.reload()
  await expect(texts(fan.page)).toHaveText(['2件目のコメント', '3件目のコメント', '1件目のコメント'])
  await expect(label(fan.page)).toHaveCount(1)
  await openMenu(commentOf(fan.page, '2件目のコメント'))
  await expect(menuOf(fan.page, ui.action.edit)).toBeVisible()
  await expect(menuOf(fan.page, ui.comment.unpin)).toHaveCount(0)
  const denied = await fan.page.request.post(`${API_URL}/api/media/interaction/comment/${firstUlid}/pin`)
  expect(await denied.json()).toMatchObject({ message: 'error.pinFailed' })

  const target = commentOf(page, '1件目のコメント')
  await target.getByText(ui.action.reply, { exact: true }).click()
  await target.getByPlaceholder(ui.comment.placeholder, { exact: true }).fill('返信')
  const replied = page.waitForResponse((res) => res.request().method() === 'POST' && res.url().endsWith('/api/media/interaction/comment'))
  await target.getByRole('button', { name: ui.action.reply, exact: true }).last().click()
  const { ulid: replyUlid } = await (await replied).json()
  const rejected = await page.request.post(`${API_URL}/api/media/interaction/comment/${replyUlid}/pin`)
  expect(await rejected.json()).toMatchObject({ message: 'error.pinReply' })

  await page.getByTitle(ui.comment.sort, { exact: true }).click()
  await page.getByRole('main').getByText(ui.commentSort.Oldest, { exact: true }).click()
  await expect(texts(page)).toHaveText(['2件目のコメント', '1件目のコメント', '3件目のコメント'])
  await openMenu(commentOf(page, '2件目のコメント'))
  await menuOf(page, ui.comment.unpin).click()
  await expect(texts(page)).toHaveText(['1件目のコメント', '2件目のコメント', '3件目のコメント'])
  await expect(label(page)).toHaveCount(0)
  await fan.context.close()
})
