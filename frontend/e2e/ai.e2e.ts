import { readFileSync } from 'node:fs'
import { Page, expect, test } from '@playwright/test'
import { SERVER_LOG } from './env'
import { createUser, login, runBackend, setPlan, ui } from './guide'
import { ffmpeg } from './media'
import { createChat } from './post-chat'
import { writeLines } from './post-paid-blog'
import { expectToast } from './purchase'

const { ai } = ui.setting.custom

const aiKey = (): string => `e2e-ok-${Date.now()}-abcd`

const aiRow = (page: Page) => page.getByRole('main').locator('[class*="_item_"]').filter({ has: page.getByRole('radio', { name: 'Gemini' }) })

const openAiSetting = async (page: Page): Promise<void> => {
  await page.goto('/setting/custom/edit')
  await expect(aiRow(page)).toBeVisible()
}

const connect = async (page: Page, key: string): Promise<void> => {
  await openAiSetting(page)
  await aiRow(page).getByPlaceholder(ui.setting.custom.aiKey).fill(key)
  await aiRow(page).getByRole('button', { name: ui.setting.custom.aiConnect, exact: true }).click()
}

const connected = async (page: Page, username: string): Promise<string> => {
  setPlan(username, 'Premium')
  await login(page, username)
  const key = aiKey()
  await connect(page, key)
  await expectToast(page, ui.setting.custom.aiConnectDone)
  return key
}

const storedKey = (username: string): string =>
  runBackend(
    [
      'from myus.db.models.user import UserAi',
      'from myus.utils.functions.crypto import decrypt_secret',
      `key = UserAi.objects.get(user__username='${username}', provider='Gemini').encrypted_key`,
      'print(key)',
      'print(decrypt_secret(key))',
    ].join('\n'),
  ).trim()

test(`${ai}は、API キーを入れて連携でき、開き直しても残る`, async ({ page }) => {
  const user = createUser('aiuser')
  const key = await connected(page, user.username)

  await page.reload()
  await expect(aiRow(page)).toContainText(ui.setting.custom.aiConnected.replace('{{suffix}}', key.slice(-4)))
})

test('間違った API キーは、知らせが出て連携できない', { tag: ['@AIX-02'] }, async ({ page }) => {
  const user = createUser('aiwrong')
  setPlan(user.username, 'Premium')
  await login(page, user.username)
  await connect(page, 'wrong-api-key-1234')
  await expectToast(page, ui.error.aiKeyInvalid)

  await page.reload()
  await expect(aiRow(page)).toContainText(ui.setting.custom.aiNotConnected)
})

test('Free のユーザーは、AI 連携の欄を使えない', async ({ page }) => {
  const user = createUser('aifree')
  await login(page, user.username)
  await openAiSetting(page)
  await expect(aiRow(page).getByPlaceholder(ui.setting.custom.aiKey)).toBeDisabled()
  await expect(aiRow(page).getByRole('button', { name: ui.setting.custom.aiConnect, exact: true })).toBeDisabled()
})

test('API キーは暗号化して保存し、ログに出さない', { tag: ['@AIX-11'] }, async ({ page }) => {
  const user = createUser('aisecret')
  const key = await connected(page, user.username)

  const [stored, decrypted] = storedKey(user.username).split('\n').slice(-2)
  expect(stored).not.toContain(key)
  expect(decrypted).toBe(key)

  const rejected = `wrong-${Date.now()}-secret`
  await aiRow(page).getByRole('button', { name: ui.setting.custom.aiDisconnect, exact: true }).click()
  await aiRow(page).getByPlaceholder(ui.setting.custom.aiKey).fill(rejected)
  await aiRow(page).getByRole('button', { name: ui.setting.custom.aiConnect, exact: true }).click()
  await expectToast(page, ui.error.aiKeyInvalid)

  const log = readFileSync(SERVER_LOG, 'utf8')
  expect(log).toContain('update_ai')
  expect(log).not.toContain(key)
  expect(log).not.toContain(rejected)
})

test('チャットで AI に聞くと返答が入力欄に入り、直して投稿すると印が付く', { tag: ['@AIX-03'] }, async ({ page }, testInfo) => {
  test.setTimeout(120_000)
  const user = createUser('aichat')
  await connected(page, user.username)
  const image = ffmpeg(testInfo.outputPath('image.jpg'), ['-f', 'lavfi', '-i', 'color=c=red:size=640x360', '-frames:v', '1'])
  const ulid = await createChat(page, `AI の部屋 ${Date.now()}`, image)
  await page.goto(`/media/chat/${ulid}`)
  const main = page.locator('[class*="_chat_section_main_"]')
  const editor = main.locator('footer .ProseMirror')

  await main.locator('footer').getByTitle(ui.message.ai.ask, { exact: true }).click()
  const question = main.locator('[class*="_ai_ask_"] textarea')
  await question.fill('今日の天気は')
  await main.locator('[class*="_ai_ask_"]').getByTitle(ui.message.ai.submit, { exact: true }).click()

  const reply = editor.getByText('テストの返答です。今日の天気は', { exact: true })
  await expect(reply).toBeVisible()
  await reply.click()
  await page.keyboard.press('End')
  await page.keyboard.type('。直しました')
  await main.locator('footer .ProseMirror').press('ControlOrMeta+Enter')
  await expect(editor).toHaveText('')

  const item = main.locator('[class*="_message_item_"]').filter({ hasText: 'テストの返答です。今日の天気は。直しました' })
  await expect(item).toHaveCount(1)
  await expect(item.locator(`[data-label="${ui.message.ai.postedLabel}"]`)).toBeVisible()
})

test('ブログのエディタで添削・整える・デザインを使い、本文に反映する', { tag: ['@AIX-05'] }, async ({ page }) => {
  test.setTimeout(120_000)
  const user = createUser('aiblog')
  await connected(page, user.username)
  await page.goto('/manage/blog/create')
  await writeLines(page, ['こんにちわ、今日はいい天気です'])
  const body = page.locator('.ProseMirror').first()
  const words = ui.textEditor.ai

  await page.getByTitle(words.title, { exact: true }).click()
  await page.getByRole('button', { name: words.tabProofread, exact: true }).click()
  await page.getByRole('button', { name: words.proofread, exact: true }).click()
  await page.getByRole('button', { name: words.apply, exact: true }).click()
  await expect(body).toContainText('こんにちは')
  await expect(body).not.toContainText('こんにちわ')

  await page.getByRole('button', { name: words.tabFormat, exact: true }).click()
  await page.getByRole('button', { name: words.formatTitle, exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: words.format, exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: words.formatApply, exact: true }).click()
  await expect(body.locator('h2')).toContainText('こんにちは')

  await writeLines(page, ['二つ目の段落です'])
  await page.getByRole('button', { name: words.tabDesign, exact: true }).click()
  await page.getByRole('button', { name: words.design, exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: words.design, exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: words.formatApply, exact: true }).click()
  await expect(body.locator('[style*="color"]').first()).toBeVisible()
})
