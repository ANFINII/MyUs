import { randomBytes } from 'node:crypto'
import { APIResponse, Page, expect, test } from '@playwright/test'
import { API_URL, PASSWORD } from './env'
import { createUser, login, runBackend, setPlan, submitLogin, ui } from './guide'
import { encodeAll, ffmpeg } from './media'
import { makeAudio, postAudio } from './post-audio'
import { fillComic, submitComic } from './post-comic'
import { fillPicture, makePictureImage, submitPicture } from './post-picture'
import { makeMovie } from './post-video'
import { FREE, PAID, makeImage, openUser, pay, postPaidBlog, saleToggle } from './purchase'

const KINDS = ['video', 'audio', 'blog', 'comic', 'picture', 'chat'] as const

type Works = Record<(typeof KINDS)[number], string>

const security = (code: string): string => runBackend(`from tests.e2e import security; security.${code}`).trim()

const copyWorks = (username: string): Works => JSON.parse(security(`copy_works('${username}')`).split('\n').at(-1)!) as Works

const detail = (page: Page, kind: string, ulid: string): Promise<APIResponse> => page.request.get(`${API_URL}/api/media/${kind}/${ulid}`)

const errorType = async (response: APIResponse): Promise<string> => ((await response.json()) as { type?: string }).type ?? ''

test('ログインせずに認証が要る API を開くと、UNAUTHENTICATED が返る', { tag: ['@SEC-01'] }, async ({ request }) => {
  const ulid = '00000000000000000000000000'

  const reads = [
    'setting/profile',
    'setting/mypage',
    'setting/custom',
    'setting/notification',
    'channel',
    'channel/subscribe',
    'user/followers',
    'user/notification',
    ...KINDS.map((kind) => `media/${kind}/me`),
    `media/collection/series/me?channel=${ulid}`,
    'media/collection/playlist/me',
    'media/collection/watch-later',
    'media/collection/watch-history',
    'payment/subscription',
    'payment/seller',
    'payment/purchase',
    'advertise/me',
    'analytics?period=28',
  ]

  for (const path of reads) {
    const response = await request.get(`${API_URL}/api/${path}`)
    expect(await errorType(response), `GET ${path}`).toBe('UNAUTHENTICATED')
  }

  const writes: [string, 'post' | 'put' | 'delete', object][] = [
    ...KINDS.map((kind): [string, 'delete', object] => [`media/${kind}`, 'delete', { ulids: [ulid] }]),
    ['media/interaction/like/media', 'post', Object.fromEntries([['ulid', ulid], ['media_type', 'Video']])],
    ['user/follow', 'post', Object.fromEntries([['ulid', ulid], ['is_follow', true]])],
    ['channel/subscribe', 'post', Object.fromEntries([['channel_ulid', ulid], ['is_subscribe', true]])],
    ['setting/custom/ai', 'put', Object.fromEntries([['provider', 'Gemini'], ['api_key', 'e2e-key']])],
    ['payment/subscription/cancel', 'post', {}],
  ]

  for (const [path, method, data] of writes) {
    const response = await request[method](`${API_URL}/api/${path}`, { data })
    expect(await errorType(response), `${method} ${path}`).toBe('UNAUTHENTICATED')
  }
})

test('ほかの人の作品は、編集の画面を開けず、削除の API も通らない', { tag: ['@SEC-02', '@SEC-03'] }, async ({ page, browser }) => {
  test.setTimeout(180_000)
  const owner = createUser('secowner')
  await login(page, owner.username)
  const works = copyWorks(owner.username)
  const context = await browser.newContext()
  const other = await context.newPage()
  await login(other, createUser('secother').username)
  const title = (target: Page) => target.getByRole('main').locator('input[name="title"]')

  for (const kind of KINDS) {
    await page.goto(`/manage/${kind}/${works[kind]}`)
    await expect(title(page), kind).toHaveValue(`e2e ${owner.username} ${kind}`)

    const loaded = other.waitForResponse((res) => res.url().includes(`/api/media/${kind}/me/${works[kind]}`))
    await other.goto(`/manage/${kind}/${works[kind]}`)
    expect((await loaded).ok(), kind).toBe(false)
    await expect(title(other), kind).toHaveCount(0)

    await other.request.delete(`${API_URL}/api/media/${kind}`, { data: { ulids: [works[kind]] } })
    expect((await detail(page, kind, works[kind])).ok(), kind).toBe(true)
  }

  security(`delete_works('${owner.username}')`)
})

test('非公開の作品は、ゲストが URL を開いても見られない', { tag: ['@SEC-04'] }, async ({ page }) => {
  test.setTimeout(180_000)
  const owner = createUser('sechidden')
  const works = copyWorks(owner.username)

  for (const kind of KINDS) expect((await detail(page, kind, works[kind])).ok(), kind).toBe(true)
  security(`set_published('${owner.username}', False)`)
  for (const kind of KINDS) {
    expect(await errorType(await detail(page, kind, works[kind])), kind).toBe('NOT_FOUND')
    await page.goto(`/media/${kind}/${works[kind]}`)
    await expect(page.getByRole('main').first()).toBeVisible()
    await expect(page.getByText(`e2e ${owner.username} ${kind}`), kind).toHaveCount(0)
  }

  security(`delete_works('${owner.username}')`)
})

test('利用を停止した人はログインできず、30日後に作品が見えなくなる', async ({ page, browser }) => {
  test.setTimeout(120_000)
  const owner = createUser('secbanned')
  const works = copyWorks(owner.username)
  const context = await browser.newContext()
  const guest = await context.newPage()

  security(`ban('${owner.username}', 29)`)
  await submitLogin(page, owner.username, PASSWORD)
  await expect(page.getByText(ui.error.userBanned, { exact: true }).first()).toBeVisible()
  expect((await detail(guest, 'blog', works.blog)).ok()).toBe(true)

  security(`ban('${owner.username}', 31)`)
  for (const kind of KINDS) expect(await errorType(await detail(guest, kind, works[kind])), kind).toBe('NOT_FOUND')

  security(`delete_works('${owner.username}')`)
})

const snake = (obj: object): Record<string, never> => Object.fromEntries(Object.entries(obj).map(([key, value]) => [key.replace(/([A-Z])/g, '_$1').toLowerCase(), value])) as Record<string, never>

const meOf = async (page: Page, path: string): Promise<Record<string, unknown>> => (await (await page.request.get(`${API_URL}/api/${path}`)).json()) as Record<string, unknown>

const defaultChannel = (username: string): string => security(`default_channel('${username}')`).split('\n').at(-1)!

test('入力した HTML のスクリプトは、コメント・ブログ・チャット・Quip・プロフィールのどれでも動かない', { tag: ['@SEC-07'] }, async ({ page, browser }) => {
  test.setTimeout(180_000)
  const owner = createUser('secxss')
  await login(page, owner.username)
  const works = copyWorks(owner.username)
  const channel = defaultChannel(owner.username)
  const payload = (mark: string): string => `<p>${mark}<img src="x" onerror="window.__xss = '${mark}'"><script>window.__xss = '${mark}'</script></p>`

  const post = async (path: string, options: Parameters<Page['request']['post']>[1]): Promise<Record<string, unknown>> => {
    const response = await page.request.post(`${API_URL}/api/${path}`, options)
    expect(response.ok(), `${path} ${await response.text()}`).toBe(true)
    return (await response.json()) as Record<string, unknown>
  }

  await post('media/interaction/comment', { data: Object.fromEntries([['type_name', 'Blog'], ['object_ulid', works.blog], ['parent_ulid', ''], ['text', payload('目印コメント')]]) })
  security(`set_richtext('${works.blog}', '''${payload('目印ブログ').replaceAll('\'', '"')}''')`)
  await post('media/interaction/message', { data: Object.fromEntries([['chat_ulid', works.chat], ['parent_ulid', ''], ['text', payload('目印チャット')], ['poll', null]]) })
  const quip = await post('quip', { multipart: snake({ channelUlid: channel, parentUlid: '', text: payload('目印クイップ') }) })
  const mypage = await meOf(page, 'setting/mypage')
  const saved = await page.request.put(`${API_URL}/api/setting/mypage`, { multipart: { email: String(mypage.email), bio: payload('目印プロフィール') } })
  expect(saved.ok()).toBe(true)
  const userUlid = String((await meOf(page, 'user/me')).ulid)

  const context = await browser.newContext()
  const viewer = await context.newPage()
  await login(viewer, createUser('secviewer').username)

  const pages: [string, string[]][] = [
    [`/media/blog/${works.blog}`, ['目印ブログ', '目印コメント']],
    [`/media/chat/${works.chat}`, ['目印チャット']],
    [`/quip/${String(quip.ulid)}`, ['目印クイップ']],
    [`/userpage/${userUlid}`, ['目印プロフィール']],
  ]

  for (const [path, marks] of pages) {
    await viewer.goto(path)
    for (const mark of marks) await expect(viewer.getByRole('main').getByText(mark).first(), path).toBeVisible()
    await viewer.waitForTimeout(1_000)
    expect(await viewer.evaluate(() => (window as unknown as { __xss?: string }).__xss), path).toBeUndefined()
    await expect(viewer.locator('main [onerror], main script'), path).toHaveCount(0)
  }

  security(`delete_works('${owner.username}')`)
})

test('画像の欄に画像でないファイルを入れると、受け付けない', { tag: ['@SEC-08'] }, async ({ page }, testInfo) => {
  test.setTimeout(120_000)
  const user = createUser('secimage')
  await login(page, user.username)
  setPlan(user.username, 'Premium')
  const channel = defaultChannel(user.username)
  const file = { name: 'fake.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('これは画像ではありません') }
  const before = security(`saved_images('${user.username}')`)
  const mypage = await meOf(page, 'setting/mypage')
  const profile = await meOf(page, 'setting/profile')
  const media = (kind: string) => ({ channelUlid: channel, categoryUlid: security(`category('${kind}')`).split('\n').at(-1)!, title: '画像でないファイル', content: '確かめ', isLimited: 'false', isPublished: 'true', publishedAt: '2026-01-01T00:00:00Z' })
  const keys = ['username', 'nickname', 'lastName', 'firstName', 'year', 'month', 'day', 'gender', 'phone', 'country', 'postalCode', 'prefecture', 'city', 'street']
  const fields = Object.fromEntries(keys.map((key) => [key, String(profile[key.replace(/([A-Z])/g, '_$1').toLowerCase()] ?? '')]))

  const requests: [string, Promise<APIResponse>][] = [
    ['オーディオ', page.request.post(`${API_URL}/api/media/audio`, { multipart: snake({ ...media('audio'), lyric: '', price: '0', audio: { name: 'a.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('ID3') }, thumbnail: file }) })],
    ['チャット', page.request.post(`${API_URL}/api/media/chat`, { multipart: snake({ ...media('chat'), price: '0', thumbnail: file }) })],
    ['Quip', page.request.post(`${API_URL}/api/quip`, { multipart: snake({ channelUlid: channel, parentUlid: '', text: '確かめ', images: file }) })],
    ['アバター', page.request.put(`${API_URL}/api/setting/profile`, { multipart: snake({ ...fields, avatarFile: file }) })],
    ['バナー', page.request.put(`${API_URL}/api/setting/mypage`, { multipart: snake({ email: String(mypage.email), bio: '', bannerFile: file }) })],
    ['チャンネル', page.request.post(`${API_URL}/api/channel`, { multipart: snake({ name: '画像でないファイル', description: '', avatarFile: file }) })],
    ['ブログ', page.request.post(`${API_URL}/api/media/blog`, { multipart: snake({ ...media('blog'), richtext: '<p>本文</p>', paidText: '', price: '0', isPromotion: 'false', thumbnail: file }) })],
    ['画像', page.request.post(`${API_URL}/api/media/picture`, { multipart: snake({ ...media('picture'), price: '0', isCommercial: 'false', thumbnail: file, images: file }) })],
    ['漫画', page.request.post(`${API_URL}/api/media/comic`, { multipart: snake({ ...media('comic'), price: '0', freePages: '0', thumbnail: file, pages: file }) })],
  ]

  for (const [name, request] of requests) {
    const response = await request
    expect.soft(response.status(), name).toBe(400)
    expect.soft(await errorType(response), name).toBe('VALIDATION')
  }
  await page.goto('/manage/video/create')
  await page.locator('select[name="categoryUlid"]').selectOption({ index: 1 })
  await page.locator('input[name="title"]').fill('画像でないサムネイル')
  await page.locator('textarea[name="content"]').fill('確かめ')
  await page.locator('input[type="file"][accept^="image"]').setInputFiles(file)
  await page.locator('input[type="file"][accept="video/*"]').setInputFiles(makeMovie(testInfo, 'movie.mp4', { size: '640x360', seconds: 3 }))
  const sent = page.waitForResponse((res) => res.request().method() === 'POST' && res.url().endsWith('/api/media/video'))
  await page.getByRole('button', { name: ui.action.create, exact: true }).click()
  expect(await (await sent).json(), '動画').toMatchObject({ type: 'VALIDATION' })
  expect(security(`saved_images('${user.username}')`)).toBe(before)
})

test('有料の部分・画像・ハイレゾ音源は、買っていない人には開けない', { tag: ['@SEC-05'] }, async ({ browser }, testInfo) => {
  test.setTimeout(240_000)
  const seller = await openUser(browser, 'secsell', true)
  const buyer = await openUser(browser, 'secbuy')
  const other = await openUser(browser, 'secnobuy')
  const flac = ffmpeg(testInfo.outputPath('hires.flac'), ['-f', 'lavfi', '-i', 'sine=duration=20:sample_rate=48000', '-ac', '2', '-sample_fmt', 's32', '-bits_per_raw_sample', '24', '-c:a', 'flac'])

  const audio = await postAudio(seller.page, testInfo, `守る楽曲 ${Date.now()}`, makeAudio(testInfo, 'song.mp3', 20), '', async () => {
    await saleToggle(seller.page).click()
    await seller.page.locator('input[type="file"][accept^=".flac"]').setInputFiles(flac)
    await seller.page.locator('input[name="price"]').fill('300')
  })

  await fillPicture(seller.page, testInfo, `守る画像 ${Date.now()}`, [makePictureImage(testInfo, 'red', 'red')])
  await saleToggle(seller.page).click()
  await seller.page.locator('input[name="price"]').fill('300')
  const picture = await submitPicture(seller.page)
  const blog = await postPaidBlog(seller.page, `守る記事 ${Date.now()}`, makeImage(testInfo.outputPath('image.jpg')), '300', ffmpeg(testInfo.outputPath('paid.jpg'), ['-f', 'lavfi', '-i', `color=c=0x${randomBytes(3).toString('hex')}:size=317x181`, '-frames:v', '1']))
  await fillComic(seller.page, testInfo, `守る漫画 ${Date.now()}`)
  await saleToggle(seller.page).click()
  await seller.page.locator('input[name="price"]').fill('300')
  await seller.page.locator('input[name="freePages"]').fill('2')
  const comic = await submitComic(seller.page)
  encodeAll()
  const bodyOf = async (page: Page, path: string): Promise<string> => JSON.stringify(await (await page.request.get(`${API_URL}/api/${path}`)).json())
  const locked = await bodyOf(other.page, `media/blog/${blog}`)
  expect(locked).toContain(FREE)
  expect(locked).not.toContain(PAID)
  const paidImage = /data:image[^"\\]{100,}/.exec(await bodyOf(seller.page, `media/blog/${blog}`))?.[0] ?? ''
  expect(paidImage).toContain('base64,')
  const where = Object.entries(JSON.parse(locked) as Record<string, unknown>).filter(([, value]) => JSON.stringify(value).includes(paidImage)).map(([key]) => key)
  expect(where).toEqual([])
  const { detail } = (await (await other.page.request.get(`${API_URL}/api/media/comic/${comic}`)).json()) as { detail: Record<string, string[]> }
  expect([detail.pages?.length, detail.page_thumbnails?.length]).toEqual([2, 2])
  const paths = [`media/audio/${audio}/hires`, `media/audio/${audio}/hires/download`, `media/picture/${picture}/download`]

  for (const path of paths) expect((await other.page.request.get(`${API_URL}/api/${path}`)).ok(), path).toBe(false)
  pay(buyer.username, 'audio', audio)
  pay(buyer.username, 'picture', picture)

  const guest = await (await browser.newContext()).newPage()
  const urls: string[] = []
  for (const path of paths) {
    const response = await buyer.page.request.get(`${API_URL}/api/${path}`)
    expect(response.ok(), path).toBe(true)
    const url = Object.values((await response.json()) as Record<string, unknown>).find((value) => String(value).includes('/private/'))
    expect(url, path).toBeTruthy()
    urls.push(String(url))
  }
  for (const url of urls) {
    const token = url.split('/private/')[1]!
    const name = JSON.parse(Buffer.from(token.split(':')[0]!, 'base64url').toString()) as string
    expect((await guest.request.get(`${url}x`)).status(), url).toBe(403)
    expect((await guest.request.get(`${API_URL}/media/${name}`)).status(), name).toBe(404)
  }
  await guest.waitForTimeout(21_000)
  for (const url of urls) expect((await guest.request.get(url)).status(), url).toBe(403)
})
