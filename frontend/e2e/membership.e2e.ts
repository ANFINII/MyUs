import { Page, TestInfo, expect, test } from '@playwright/test'
import { createUser, login, runBackend, setPlan, ui } from './guide'
import { waitMail } from './mail'
import { encodeAll } from './media'
import { defaultChannel, end, join, limit, scheduleCancel, setupOwner } from './membership'
import { makeAudio, postAudio } from './post-audio'
import { fillComic, submitComic } from './post-comic'
import { fillBlog, makeBlogImage, submit, writeLines } from './post-paid-blog'
import { fillPicture, makePictureImage, submitPicture } from './post-picture'
import { makeMovie, postVideo } from './post-video'
import { expectToast, openUser } from './purchase'

const { membership, setting } = ui
const mypage = setting.mypage

const dialog = (page: Page) => page.getByRole('dialog')
const main = (page: Page) => page.getByRole('main')

const openSetting = async (page: Page, channel: string): Promise<void> => {
  await page.goto(`/manage/channel/${channel}`)
  await main(page).getByRole('button', { name: new RegExp(`^(${mypage.membershipCreate}|${ui.action.edit})$`) }).click()
  await expect(dialog(page)).toBeVisible()
}

const toggle = (page: Page) => dialog(page).getByText(mypage.membershipOpen, { exact: true }).locator('..').locator('[class*="_toggle_"]')
const price = (page: Page) => dialog(page).locator('input[name="price"]')
const description = (page: Page) => dialog(page).locator('textarea[name="description"]')

const open = async (page: Page, channel: string, intro: string): Promise<void> => {
  await openSetting(page, channel)
  await toggle(page).click()
  await price(page).fill('300')
  await description(page).fill(intro)
  await dialog(page).getByRole('button', { name: mypage.membershipCreate, exact: true }).click()
  await expectToast(page, mypage.membershipCreated)
}

const savePrice = async (page: Page, value: string): Promise<{ status: number; body: string }> => {
  await price(page).fill(value)
  const saved = page.waitForResponse((res) => res.request().method() === 'POST' && res.url().includes('/membership'))
  await dialog(page).getByRole('button', { name: ui.action.save, exact: true }).click()
  const response = await saved
  return { status: response.status(), body: await response.text() }
}

const owner = (subscriber = 1000): { username: string; email: string } => {
  const user = createUser('mbowner')
  setupOwner(user.username, subscriber)
  return user
}

test('口座が無いと開けず、登録者が足りないと開けず、Standard には Premium の案内が出る', { tag: ['@MEM-01', '@MEM-02', '@MEM-03'] }, async ({ page }) => {
  const expectClosed = async (hint: string): Promise<void> => {
    const user = createUser('mbcheck')
    if (hint === mypage.membershipSellerHint) {
      setPlan(user.username, 'Premium')
      runBackend(`from myus.db.models.channel import Channel\nChannel.objects.filter(owner__username='${user.username}').update(subscriber_count=1000)`)
    }
    if (hint === mypage.membershipPlanHint) {
      setupOwner(user.username)
      setPlan(user.username, 'Standard')
    }
    if (hint.startsWith(mypage.membershipSubscriberHint.split('{{')[0]!)) setupOwner(user.username, 999)
    await login(page, user.username)
    await openSetting(page, defaultChannel(user.username))
    await expect(dialog(page).getByText(hint, { exact: true })).toBeVisible()
    await expect(price(page)).toBeDisabled()
    await expect(dialog(page).getByRole('button', { name: mypage.membershipCreate, exact: true })).toHaveCount(0)
  }

  await expectClosed(mypage.membershipSellerHint)
  await expectClosed(mypage.membershipSubscriberHint.replace('{{count}}', '1,000'))
  await expectClosed(mypage.membershipPlanHint)
})

test('月額は 300 円から 10,000 円まで、紹介の文は 500 文字まで保存できる', { tag: ['@MEM-05'] }, async ({ page }) => {
  const user = owner()
  await login(page, user.username)
  const channel = defaultChannel(user.username)
  await open(page, channel, 'あ'.repeat(500))

  for (const [value, ok] of [['299', false], ['10001', false], ['300', true], ['10000', true]] as const) {
    await openSetting(page, channel)
    const result = await savePrice(page, value)
    expect(result.status === 200, value).toBe(ok)
    await expect(dialog(page)).toHaveCount(ok ? 0 : 1)
  }

  await openSetting(page, channel)
  await expect(price(page)).toHaveValue('10000')
  await expect(description(page)).toHaveValue('あ'.repeat(500))
  await description(page).press('End')
  await description(page).pressSequentially('い')
  await expect(description(page)).toHaveValue('あ'.repeat(500))
})

test('ゲストがメンバー限定の投稿を開くと、中身は返らず、壁のカードが出る', { tag: ['@MEM-07'] }, async ({ page }, testInfo) => {
  test.setTimeout(240_000)
  const user = owner()
  await login(page, user.username)
  await open(page, defaultChannel(user.username), '限定の紹介')

  const image = makeBlogImage(testInfo.outputPath('image.jpg'))
  await fillBlog(page, '限定の記事', image)
  await writeLines(page, ['限定の本文'])
  const blog = await submit(page)
  await fillComic(page, testInfo, '限定の漫画')
  const comic = await submitComic(page)
  await fillPicture(page, testInfo, '限定の画像', [makePictureImage(testInfo, 'red', 'red')])
  const picture = await submitPicture(page)
  const audio = await postAudio(page, testInfo, '限定の曲', makeAudio(testInfo, 'song.mp3', 3))
  const video = await postVideo(page, testInfo, '限定の動画', makeMovie(testInfo, 'movie.mp4', { size: '640x360', seconds: 3 }))

  encodeAll()

  const posts = [
    ['blog', blog, ['richtext']],
    ['comic', comic, ['pages']],
    ['picture', picture, ['images']],
    ['audio', audio, ['audio', 'lyric']],
    ['video', video, ['video', 'convert']],
  ] as const

  const guest = await page.context().browser()!.newContext()
  const guestPage = await guest.newPage()

  const detailOf = async (kind: string, ulid: string): Promise<Record<string, unknown>> => {
    const loaded = guestPage.waitForResponse((res) => new URL(res.url()).pathname.endsWith(`/api/media/${kind}/${ulid}`))
    await guestPage.goto(`/media/${kind}/${ulid}`)
    const response = await loaded
    const body = await response.json()
    expect(body.detail, `${kind} ${response.status()} ${JSON.stringify(body)}`).toBeTruthy()
    return body.detail
  }

  for (const [kind, ulid, keys] of posts) {
    const open_ = await detailOf(kind, ulid)
    expect(keys.some((key) => open_[key]?.toString().length), `${kind} は限定にする前は中身がある`).toBeTruthy()
    limit(kind, ulid)
    const closed = await detailOf(kind, ulid)
    for (const key of keys) expect(closed[key]?.toString() ?? '', `${kind}.${key}`).toBe('')
    await expect(guestPage.getByText(membership.bannerTitle.replace('{{name}}', String((closed.channel as { name: string }).name)), { exact: true }).first()).toBeVisible()
  }
  await guest.close()
})

test('メンバー限定の壁に値段と紹介の文が出て、長い紹介はスクロールし、ユーザーページからも開ける', { tag: ['@MEM-08', '@MEM-09'] }, async ({ page }, testInfo) => {
  test.setTimeout(180_000)
  const user = owner()
  await login(page, user.username)
  const channel = defaultChannel(user.username)
  const intro = Array.from({ length: 20 }, (_, i) => `紹介の${i + 1}行目`).join('\n')
  await open(page, channel, intro)
  await fillBlog(page, '壁の確かめ', makeBlogImage(testInfo.outputPath('image.jpg')))
  await writeLines(page, ['限定の本文'])
  const blog = await submit(page)
  limit('blog', blog)

  await page.context().clearCookies()
  await page.evaluate(() => localStorage.clear())
  await page.goto(`/media/blog/${blog}`)
  const wall = main(page).locator('[class*="_wall_"]')
  await expect(wall.getByText(/[￥¥]300/)).toContainText(membership.perMonth)
  await expect(wall.getByText(membership.tax, { exact: true })).toBeVisible()
  await expect(wall.getByText('紹介の1行目')).toBeVisible()
  await expect(wall.getByText(membership.terms, { exact: true })).toBeVisible()
  await expect(wall.getByRole('link', { name: ui.menu.commerce.title, exact: true })).toHaveAttribute('href', '/menu/commerce')
  await expect(wall.getByRole('button', { name: ui.status.login, exact: true })).toBeVisible()
  const box = wall.locator('[class*="_intro_"]').first()
  const size = await box.evaluate((el) => ({ client: el.clientHeight, scroll: el.scrollHeight, mask: getComputedStyle(el).maskImage }))
  expect(size.client).toBe(256)
  expect(size.scroll).toBeGreaterThan(size.client)
  expect(size.mask).toContain('linear-gradient')

  await login(page, createUser('mbvisitor').username)
  const ownerUlid = runBackend(`from myus.db.models.user import User\nprint(User.objects.get(username='${user.username}').ulid)`).trim().split('\n').at(-1)!
  await page.goto(`/userpage/${ownerUlid}?channel=${channel}`)
  await main(page).getByRole('button', { name: membership.join, exact: true }).click()
  await expect(dialog(page).locator('[class*="_wall_"]')).toBeVisible()
  await expect(dialog(page).getByRole('button', { name: membership.join, exact: true })).toBeVisible()
})

const postLimitedBlog = async (page: Page, testInfo: TestInfo): Promise<string> => {
  await fillBlog(page, `限定の記事 ${Date.now()}`, makeBlogImage(testInfo.outputPath('image.jpg')))
  await writeLines(page, ['限定の本文'])
  const ulid = await submit(page)
  limit('blog', ulid)
  return ulid
}

const likeOf = (page: Page) => main(page).locator('[class*="_media_detail_left_"] > section').first().locator('div[class^="_count_"]').filter({ has: page.locator('button') }).first()

const writeComment = async (page: Page, text: string): Promise<void> => {
  await page.getByTitle(ui.comment.write, { exact: true }).click()
  await page.getByPlaceholder(ui.comment.placeholder, { exact: true }).fill(text)
  await page.getByRole('button', { name: ui.comment.submit, exact: true }).click()
}

const userpageOf = (username: string): string => {
  const ulid = runBackend(`from myus.db.models.user import User\nprint(User.objects.get(username='${username}').ulid)`).trim().split('\n').at(-1)!
  return `/userpage/${ulid}?channel=${defaultChannel(username)}`
}

test('加入するとメールが届いて中身が見られ、コメントといいねができ、解約すると期間の終わりまで見られる', { tag: ['@MEM-11', '@MEM-12', '@MEM-14', '@MEM-24'] }, async ({ browser }, testInfo) => {
  test.setTimeout(240_000)
  const seller = await openUser(browser, 'mbseller')
  setupOwner(seller.username)
  const member = await openUser(browser, 'mbmember')
  const other = await openUser(browser, 'mbother')
  const channel = defaultChannel(seller.username)
  await open(seller.page, channel, '加入の紹介')
  const path = `/media/blog/${await postLimitedBlog(seller.page, testInfo)}`
  const userpage = userpageOf(seller.username)
  const text = main(member.page).getByText('限定の本文', { exact: true })

  await seller.page.goto(userpage)
  await expect(main(seller.page).getByRole('button', { name: membership.join, exact: true })).toBeDisabled()

  await member.page.goto(path)
  await expect(text).toHaveCount(0)
  join(member.username, channel)

  const mail = await waitMail(`${member.username}@example.com`, '【MyUs】メンバーシップに入りました')
  const body = mail.body.replace(/<style[\s\S]*?<\/style>|<[^>]+>/g, ' ').replace(/\s+/g, ' ')
  expect(body).toContain(`${seller.username} のメンバーシップに入りました`)
  expect(body).toMatch(/月額は \S*300\S* で/)
  expect(body).toMatch(/次の更新日 \d{4}年\d{1,2}月\d{1,2}日/)
  expect(mail.body).toContain(userpage.split('?')[0]!)

  await member.page.reload()
  await expect(text).toBeVisible()
  await expect(likeOf(member.page)).toHaveText('0')
  await likeOf(member.page).getByRole('button').click()
  await expect(likeOf(member.page)).toHaveText('1')
  await writeComment(member.page, 'メンバーのコメント')
  await expect(main(member.page).getByText('メンバーのコメント', { exact: true })).toBeVisible()

  await other.page.goto(path)
  await expect(main(other.page).locator('[class*="_wall_"]')).toBeVisible()
  await expect(main(other.page).locator('[inert]').first()).toBeAttached()
  await expect(main(other.page).getByText('限定の本文', { exact: true })).toHaveCount(0)

  await member.page.goto(userpage)
  await main(member.page).getByRole('button', { name: membership.member, exact: true }).click()
  await expect(dialog(member.page).getByText(membership.memberNotice.replace('{{name}}', seller.username), { exact: true })).toBeVisible()
  await expect(dialog(member.page).getByRole('button', { name: membership.cancel, exact: true })).toBeVisible()

  scheduleCancel(member.username, channel)
  await member.page.goto(userpage)
  await main(member.page).getByRole('button', { name: membership.member, exact: true }).click()
  await expect(dialog(member.page).getByText(membership.canceledNotice.split('{{')[0]!)).toBeVisible()
  await member.page.goto(path)
  await expect(text).toBeVisible()

  end(member.username, channel)

  const rejected = async (path: string, action: () => Promise<void>): Promise<void> => {
    const sent = member.page.waitForResponse((res) => res.request().method() === 'POST' && res.url().includes(path))
    await action()
    expect(await (await sent).json()).toMatchObject({ type: 'FORBIDDEN' })
  }

  await rejected('/like/media', () => likeOf(member.page).getByRole('button').click())
  await rejected('/media/interaction/comment', () => writeComment(member.page, '期限の後のコメント'))
  await member.page.reload()
  await expect(text).toHaveCount(0)
})
