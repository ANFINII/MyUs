import { Browser, Page, expect, test } from '@playwright/test'
import { login, runGuide, ui } from '../guide'

const CARD_COLOR = 'rgb(255, 255, 255)'
const HOVER_COLOR = 'rgb(245, 245, 245)'
const CLEAR_COLOR = 'rgba(0, 0, 0, 0)'

const openPage = async (browser: Browser, username: string): Promise<Page> => {
  const page = await (await browser.newContext()).newPage()
  await login(page, username)
  return page
}

const quipText = `UI テストの Quip ${Date.now()}`

test.describe.serial('Quip', () => {
  test('ユーザーガイドの手順で発信する', { tag: ['@QIP-01'] }, async ({ page }) => {
    await login(page, 'xiaoyan')
    const dialog = page.getByRole('dialog', { name: ui.quip.create })

    await runGuide('quip', {
      s1: async (_, text) => {
        expect(text).toContain('Quip')
        await page.locator('header').getByTitle('Quip', { exact: true }).click()
        await expect(page).toHaveURL(/\/quip/)
      },
      s2: async ([submit = '']) => {
        await page.getByRole('button', { name: submit, exact: true }).click()
        await expect(dialog).toBeVisible()
      },
      s3: async () => {
        await dialog.locator('[contenteditable="true"]').fill(quipText)
      },
      s4: async ([submit = '']) => {
        await dialog.getByRole('button', { name: submit, exact: true }).click()
        await expect(page.getByRole('article').filter({ hasText: quipText })).toBeVisible()
      },
    })

    await page.goto('/quip?tab=new')
    await expect(page.getByRole('article').filter({ hasText: quipText })).toBeVisible()
  })

  test('リポストは枠の中だけが押せて、色が変わる', async ({ browser }) => {
    const page = await openPage(browser, 'souhi')
    await page.goto('/quip?tab=new')
    await page.getByRole('article').filter({ hasText: quipText }).getByRole('button', { name: ui.quip.repost.add }).click()
    await expect(page.getByText(ui.quip.repost.added)).toBeVisible()
    await page.goto('/quip?tab=follow')

    const article = page.getByRole('article').filter({ hasText: quipText })
    const box = article.locator('[class*="repost_box"]')
    const label = article.getByText('がリポスト')

    await label.hover()
    await expect(article).toHaveCSS('background-color', CARD_COLOR)
    await expect(box).toHaveCSS('background-color', CLEAR_COLOR)
    await label.click()
    await expect(page).toHaveURL(/\/quip\?tab=follow$/)

    await article.getByRole('button', { name: ui.quip.reply.label }).click()
    const dialog = page.getByRole('dialog', { name: ui.quip.reply.label })
    await dialog.click({ position: { x: 8, y: 80 } })
    await expect(page).toHaveURL(/\/quip\?tab=follow$/)
    await dialog.getByRole('button').first().click()

    await box.hover({ position: { x: 4, y: 4 } })
    await expect(box).toHaveCSS('background-color', HOVER_COLOR)
    await box.click({ position: { x: 4, y: 4 } })
    await expect(page).toHaveURL(/\/quip\/[0-9A-Z]{26}$/)
    await page.context().close()
  })
})
