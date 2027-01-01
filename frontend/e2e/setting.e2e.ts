import { Page, expect, test } from '@playwright/test'
import { createUser, login, openProfileMenu, runGuide, ui } from './guide'

const TOGGLE = '[class*="_toggle_"]'

const openUserpage = async (page: Page): Promise<string> => {
  await page.goto('/setting/mypage')
  await page.getByRole('button', { name: ui.setting.mypage.userpage, exact: true }).click()
  await expect(page).toHaveURL(/\/userpage\//)
  return new URL(page.url()).pathname
}

const follow = async (page: Page, userpage: string): Promise<void> => {
  await page.goto(userpage)
  await page.getByRole('main').getByRole('button', { name: ui.follow.follow, exact: true }).click()
  await expect(page.getByRole('main').getByRole('button', { name: ui.follow.followed, exact: true })).toBeVisible()
}

const openNotice = async (page: Page): Promise<void> => {
  await page.goto('/setting/mypage')
  const loaded = page.waitForResponse((res) => res.url().includes('/notification') && res.request().method() === 'GET')
  await page.locator('header [class*="_nav_6"]').click()
  await loaded
}

const noticeOf = (page: Page, nickname: string) => page.getByTitle(ui.noticeMenu.follow.replace('{{nickname}}', nickname), { exact: true })

test('アカウント設定を変える', { tag: ['@SET-01'] }, async ({ page }) => {
  const { username } = createUser('prof')
  const nickname = `${username}改`
  const main = page.getByRole('main')
  const row = (label: string) => main.getByRole('row').filter({ has: page.getByText(label, { exact: true }) })
  await login(page, username)

  await runGuide('profile', {
    s1: async ([account = '', edit = '']) => {
      await openProfileMenu(page, account)
      await main.getByRole('button', { name: edit, exact: true }).click()
      await expect(page).toHaveURL(/\/setting\/profile\/edit$/)
    },
    s2: async () => {
      await page.locator('input#avatar').setInputFiles('public/image/ogp.png')
      await page.locator('input[name="nickname"]').fill(nickname)
      await page.locator('input[name="lastName"]').fill('設定')
      await page.locator('input[name="firstName"]').fill('花子')
      await row(ui.setting.profile.birthday).getByRole('button').click()
      await page.getByRole('combobox', { name: 'year' }).selectOption('1985')
      await page.getByRole('combobox', { name: 'month' }).selectOption('4')
      await page.getByRole('combobox', { name: 'day' }).selectOption('12')
      await page.getByRole('button', { name: ui.input.decide, exact: true }).click()
      await page.locator('select[name="country"]').selectOption('US')
    },
    s3: { skip: '住所の自動入力は外部の郵便番号の検索を使うので、確かめていない' },
    s4: async ([save = '']) => {
      await page.getByRole('button', { name: save, exact: true }).click()
      await expect(page).toHaveURL(/\/setting\/profile$/)
    },
  })

  await page.reload()
  await expect(row(ui.setting.profile.nickname)).toContainText(nickname)
  await expect(row(ui.setting.profile.name).first()).toContainText('設定')
  await expect(row(ui.setting.profile.birthday)).toContainText('1985')
  await expect(row(ui.setting.profile.country)).toContainText(ui.country.US)

  await openUserpage(page)
  await expect(main.getByTitle(nickname, { exact: true }).first()).toBeVisible()
  await expect(main.locator(`img[title="${nickname}"]`).last()).toHaveAttribute('src', /\/media\//)
})

test('チャンネルを作る', { tag: ['@SET-05'] }, async ({ page }) => {
  const { username } = createUser('chan')
  const name = `${username}の2つめ`
  await login(page, username)

  await runGuide('channel', {
    s1: async ([create = '']) => {
      await page.goto('/manage/channel')
      await page.getByRole('button', { name: create, exact: true }).click()
      await expect(page).toHaveURL(/\/manage\/channel\/create$/)
    },
    s2: async ([channelName = '', description = '']) => {
      await page.getByRole('textbox', { name: channelName }).fill(name)
      await page.getByRole('textbox', { name: description }).fill('UI テストのチャンネル')
    },
    s3: async ([create = '']) => {
      await page.getByRole('button', { name: create, exact: true }).click()
      await expect(page).toHaveURL(/\/manage\/channel\/(?!create)[0-9A-Z]{26}$/)
    },
  })

  await page.goto('/manage/channel')
  await expect(page.getByRole('main').getByText(name, { exact: true })).toBeVisible()
  await page.goto('/manage/video/create')
  await expect(page.locator('select[name="channelUlid"] option')).toHaveText([username, name])
})

test('オフにした通知は届かない', async ({ page, browser }) => {
  const receiver = createUser('notice')
  const first = createUser('first')
  const second = createUser('second')
  await login(page, receiver.username)
  const userpage = await openUserpage(page)
  const context = await browser.newContext()
  const sender = await context.newPage()
  await login(sender, first.username)
  await follow(sender, userpage)
  await openNotice(page)
  await expect(noticeOf(page, first.username)).toBeVisible()

  const followRow = page.getByRole('main').getByRole('row').filter({ hasText: ui.setting.notification.item.replace('{{name}}', 'Follow') })
  const toggles = page.getByRole('main').locator(TOGGLE)
  const toggleCount = Object.keys(ui.setting.notification.itemDescription).length
  await runGuide('notification', {
    s1: async ([settings = '', edit = '']) => {
      await openNotice(page)
      await page.getByText(settings, { exact: true }).click()
      await expect(page).toHaveURL(/\/setting\/notification$/)
      await expect(toggles).toHaveCount(toggleCount)
      await page.getByRole('button', { name: edit, exact: true }).click()
      await expect(page).toHaveURL(/\/setting\/notification\/edit$/)
    },
    s2: async () => {
      await expect(page.getByRole('button', { name: ui.action.save, exact: true })).toBeVisible()
      await followRow.locator(TOGGLE).click()
      await expect(followRow.locator(TOGGLE)).not.toHaveClass(/_active_/)
    },
    s3: { skip: '通知音の範囲は確かめていない' },
    s4: async ([save = '']) => {
      await page.getByRole('button', { name: save, exact: true }).click()
      await expect(page).toHaveURL(/\/setting\/notification$/)
      await expect(page.getByRole('button', { name: ui.action.edit, exact: true })).toBeVisible()
      await expect(followRow.locator(TOGGLE)).not.toHaveClass(/_active_/)
    },
  })

  await sender.getByRole('main').getByRole('button', { name: ui.follow.followed, exact: true }).waitFor()
  const other = await browser.newContext()
  const otherSender = await other.newPage()
  await login(otherSender, second.username)
  await follow(otherSender, userpage)
  await openNotice(page)
  await expect(page.getByText(ui.setting.notification.title, { exact: true }).first()).toBeVisible()
  await expect(noticeOf(page, second.username)).toHaveCount(0)
  await context.close()
  await other.close()
})
