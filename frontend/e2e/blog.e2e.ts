import { Page, expect, test } from '@playwright/test'
import { createUser, login, makeSeller, ui } from './guide'
import { ffmpeg } from './media'

const fillBlog = async (page: Page, title: string, image: string): Promise<void> => {
  await page.goto('/manage/blog/create')
  await page.locator('select[name="categoryUlid"]').selectOption({ index: 1 })
  await page.locator('input[name="title"]').fill(title)
  await page.locator('textarea[name="content"]').fill('UI テストで投稿した記事')
  await page.locator('input[type="file"][accept^="image"]').first().setInputFiles(image)
}

const submit = async (page: Page): Promise<string> => {
  await page.getByRole('button', { name: ui.action.create, exact: true }).click()
  await expect(page).toHaveURL(/\/manage\/blog\/(?!create)[0-9A-Z]{26}$/)
  return page.url().split('/').pop()!
}

const makeImage = (path: string): string => ffmpeg(path, ['-f', 'lavfi', '-i', 'testsrc=size=640x360', '-frames:v', '1'])

const writeLines = async (page: Page, lines: string[]): Promise<void> => {
  await page.locator('.ProseMirror').first().click()
  for (const line of lines) {
    await page.keyboard.insertText(line)
    await page.keyboard.press('Enter')
  }
}

const select = async (page: Page, text: string): Promise<void> => {
  await page.locator('.ProseMirror').first().getByText(text, { exact: true }).click({ clickCount: 3 })
}

const tool = (page: Page, title: string) => page.getByRole('button', { name: title, exact: true }).first()

test('飾りを付けた記事を投稿して、詳細の目次で移る', { tag: ['@BLG-01'] }, async ({ page }, testInfo) => {
  test.setTimeout(120_000)
  const image = makeImage(testInfo.outputPath('image.jpg'))
  await login(page, createUser('blog').username)
  await fillBlog(page, '飾りの確かめ', image)
  const filler = Array.from({ length: 30 }, (_, i) => `本文の${i + 1}行目`)
  await writeLines(page, ['はじめの見出し', '太字の行', '色の行', '項目の行', 'コードの行', '引用の行', 'リンクの行', ...filler, '次の見出し', '終わりの行'])

  const heading = page.locator('[class*="_toolbar_"] select').first()
  for (const text of ['はじめの見出し', '次の見出し']) {
    await select(page, text)
    await heading.selectOption('2')
  }
  await select(page, '太字の行')
  await tool(page, ui.textEditor.bold).click()
  await select(page, '色の行')
  await tool(page, ui.textEditor.color).click()
  await page.getByRole('button', { name: ui.textEditor.apply, exact: true }).click()
  await select(page, '項目の行')
  await tool(page, ui.textEditor.bulletList).click()
  await select(page, 'コードの行')
  await tool(page, ui.textEditor.codeBlock).click()
  await select(page, '引用の行')
  await tool(page, ui.textEditor.blockquote).click()
  await select(page, 'リンクの行')
  await tool(page, ui.textEditor.link).click()
  await page.getByPlaceholder(ui.textEditor.urlPlaceholder, { exact: true }).fill('https://example.com/')
  await page.getByRole('button', { name: ui.textEditor.insert, exact: true }).click()
  await page.locator('.ProseMirror').first().getByText('終わりの行', { exact: true }).click()
  await page.keyboard.press('End')
  await page.locator('[class*="_toolbar_"] input[type="file"]').first().setInputFiles(image)
  await page.getByRole('button', { name: ui.textEditor.insert, exact: true }).click()
  const ulid = await submit(page)

  await page.goto(`/media/blog/${ulid}`)
  const article = page.getByRole('main').locator('[class*="_article_"]')
  await expect(article.locator('h2')).toHaveText([/はじめの見出し/, /次の見出し/])
  await expect(article.locator('strong')).toHaveText('太字の行')
  await expect(article.locator('span[style*="color"]')).toHaveText('色の行')
  await expect(article.locator('ul li')).toHaveText('項目の行')
  await expect(article.locator('pre')).toHaveText('コードの行')
  await expect(article.locator('blockquote')).toHaveText('引用の行')
  await expect(article.locator('a[href="https://example.com/"]')).toHaveText('リンクの行')
  await expect.poll(() => article.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)

  const next = article.locator('h2').last()
  await expect(next).not.toBeInViewport()
  const toc = page.getByRole('navigation', { name: ui.toc })
  await article.hover()
  await page.mouse.wheel(0, 600)
  await toc.getByRole('button', { name: /はじめの見出し/ }).click()
  await toc.getByRole('button', { name: '次の見出し', exact: true }).click()
  await expect(next).toBeInViewport()

  await page.setViewportSize({ width: 1920, height: 900 })
  await page.goto(`/media/blog/${ulid}`)
  await page.getByRole('main').getByRole('button', { name: ui.mediaDetail.asideDown, exact: true }).first().click()
  const side = page.getByRole('complementary').getByRole('navigation', { name: ui.toc })
  await expect(side).toBeVisible()
  await expect(next).not.toBeInViewport()
  await side.getByRole('button', { name: '次の見出し' }).click()
  await expect(next).toBeInViewport()
})

test('本文の script は動かない', { tag: ['@BLG-06'] }, async ({ page }, testInfo) => {
  const typed = '<script>window.__xss=1</script>'
  const raw = '<script>window.__xss=2</script><img src="x" onerror="window.__xss=3">'
  await login(page, createUser('xss').username)
  await fillBlog(page, 'script の確かめ', makeImage(testInfo.outputPath('image.jpg')))
  await writeLines(page, [typed, '差し込む場所'])
  const ulid = await submit(page)

  await page.route(`**/media/blog/${ulid}`, async (route) => {
    const body = route.request().postData()
    if (route.request().method() !== 'PUT' || body === null) return route.fallback()
    await route.continue({ postData: body.replace('差し込む場所', raw) })
  })
  const saved = page.waitForResponse((res) => res.request().method() === 'PUT' && res.url().includes(ulid))
  await page.getByRole('button', { name: ui.action.save, exact: true }).click()
  const response = await saved
  expect(response.ok()).toBe(true)
  expect(response.request().postData()).toContain(raw)

  await page.goto(`/media/blog/${ulid}`)
  const article = page.getByRole('main').locator('[class*="_article_"]')
  await expect(article.getByText(typed, { exact: true })).toBeVisible()
  await expect(article.getByText('差し込む場所')).toHaveCount(0)
  await expect(article.locator('[onerror]')).toHaveCount(0)
  await expect(article.locator('script')).toHaveCount(0)
  expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined()
})

test('有料の続きは、ゲストと買っていない人に出ない', { tag: ['@BLG-09'] }, async ({ page }, testInfo) => {
  test.setTimeout(120_000)
  const free = '誰でも読める部分'
  const paid = '買った人だけが読める部分'
  const seller = createUser('seller')
  const reader = createUser('reader')
  makeSeller(seller.username)
  await login(page, seller.username)
  await fillBlog(page, '有料の確かめ', makeImage(testInfo.outputPath('image.jpg')))
  await writeLines(page, [free])
  await page.getByText(ui.manage.form.sale, { exact: true }).locator('..').locator('[class*="_toggle_"]').click()
  await page.locator('.ProseMirror').last().click()
  await page.keyboard.insertText(paid)
  await page.locator('input[name="price"]').fill('300')
  const ulid = await submit(page)
  await page.goto(`/media/blog/${ulid}`)
  await expect(page.getByRole('main').getByText(paid)).toBeVisible()

  const expectLocked = async (): Promise<void> => {
    const loaded = page.waitForResponse((res) => res.url().includes(`/media/blog/${ulid}`) && res.request().resourceType() !== 'document')
    await page.goto(`/media/blog/${ulid}`)
    const body = JSON.stringify(await (await loaded).json())
    expect(body).toContain(free)
    expect(body).not.toContain(paid)
    await expect(page.getByRole('main').getByText(free)).toBeVisible()
    await expect(page.getByRole('main').getByText(paid)).toHaveCount(0)
    await expect(page.getByText(ui.media.blog.paywallTitle, { exact: true })).toBeVisible()
  }

  await page.context().clearCookies()
  await page.evaluate(() => localStorage.clear())
  await expectLocked()
  await login(page, reader.username)
  await expectLocked()
})
