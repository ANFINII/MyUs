/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { Page, expect, test } from '@playwright/test'
import { createUser, login, makeSeller, runBackend, ui } from './guide'

const mypage = ui.setting.mypage
const csv = ui.manage.salesCsv

const callSales = (call: string): string => runBackend(`from tests.e2e.sales import *; ${call}`).trim().split('\n').at(-1) ?? ''

const sellerRow = (page: Page) => page.getByRole('main').getByRole('row').filter({ has: page.getByText(mypage.seller, { exact: true }) })

const openChannelEdit = async (page: Page, username: string): Promise<void> => {
  await page.goto('/manage/channel')
  await page.getByRole('main').getByRole('link', { name: username }).first().click()
  await expect(page).toHaveURL(/\/manage\/channel\/[0-9A-Z]{26}$/)
}

test('口座が無い日本の Free のユーザーは、マイページ設定だけに口座の登録が出る', { tag: ['@SEL-01'] }, async ({ page }) => {
  await login(page, createUser('sellernone').username)
  await page.goto('/setting/mypage')
  const row = sellerRow(page)
  const button = row.getByRole('button', { name: mypage.sellerRegister, exact: true })
  await expect(row.getByText(mypage.sellerNone)).toBeVisible()
  await expect(button).toBeVisible()
  const rowBox = (await row.boundingBox())!
  const buttonBox = (await button.boundingBox())!
  expect(rowBox.x + rowBox.width - (buttonBox.x + buttonBox.width)).toBeLessThan(24)

  await page.goto('/setting/mypage/edit')
  await expect(page.getByRole('main').getByText(mypage.bio, { exact: true })).toBeVisible()
  await expect(page.getByRole('main').getByText(mypage.seller, { exact: true })).toHaveCount(0)
  await expect(page.getByRole('main').getByRole('button', { name: mypage.sellerRegister, exact: true })).toHaveCount(0)

  await page.goto('/setting/payment')
  await expect(page.getByRole('main').getByText('Premium', { exact: true }).first()).toBeVisible()
  await expect(page.getByRole('main').getByText(mypage.seller, { exact: true })).toHaveCount(0)
  await expect(page.getByRole('main').getByRole('button', { name: mypage.sellerRegister, exact: true })).toHaveCount(0)
})

test('国/地域が日本以外のユーザーには、口座を登録するボタンが出ない', { tag: ['@SEL-05'] }, async ({ page }) => {
  const user = createUser('sellerus')
  callSales(`set_country('${user.username}', 'US')`)
  await login(page, user.username)
  await page.goto('/setting/mypage')
  const row = sellerRow(page)
  await expect(row.getByText(ui.error.sellerCountryUnavailable, { exact: true })).toBeVisible()
  await expect(row.getByRole('button')).toHaveCount(0)
})

test('条件か口座が足りないチャンネルは、広告収益を有効にできない', { tag: ['@SEL-10'] }, async ({ page, browser }) => {
  const short = createUser('sharefew')
  callSales(`set_channel_stats('${short.username}', 12, 34)`)
  await login(page, short.username)
  await openChannelEdit(page, short.username)
  const main = page.getByRole('main')
  await expect(main.getByText(mypage.adShareConditionHint.replace('{{subscriber}}', '12').replace('{{view}}', '34'))).toBeVisible()
  await expect(main.getByRole('button', { name: mypage.adShareEnable, exact: true })).toBeDisabled()

  const ready = createUser('sharenoacct')
  runBackend(`from tests.e2e.advertise import meet_ad_share_condition; meet_ad_share_condition('${ready.username}')`)
  const context = await browser.newContext()
  const other = await context.newPage()
  await login(other, ready.username)
  await openChannelEdit(other, ready.username)
  await expect(other.getByRole('main').getByText(mypage.adShareSellerHint)).toBeVisible()
  await expect(other.getByRole('main').getByRole('button', { name: mypage.adShareEnable, exact: true })).toBeDisabled()
  await context.close()
})

test('年を選んで、売上の明細の CSV をダウンロードできる', { tag: ['@SEL-06'] }, async ({ page }) => {
  const seller = createUser('salescsv')
  const buyer = createUser('salesbuyer')
  makeSeller(seller.username)
  const year = Number(callSales(`seed_sales('${seller.username}', '${buyer.username}')`))
  await login(page, seller.username)
  await page.goto('/manage/purchase')
  const main = page.getByRole('main')
  await main.getByText(ui.manage.purchaseTab.sale, { exact: true }).click()

  const header = [csv.occurredAt, csv.entryType, csv.paymentType, csv.amount, csv.fee, csv.earning, csv.currency]

  const download = async (selected: number): Promise<string[]> => {
    await main.locator('select').filter({ hasText: csv.year.replace('{{year}}', String(selected)) }).selectOption(String(selected))
    const started = page.waitForEvent('download')
    await main.getByRole('button', { name: csv.download, exact: true }).click()
    const file = await started
    expect(file.suggestedFilename()).toBe(`myus-sales-${selected}.csv`)
    return readFileSync((await file.path())!, 'utf8').replace(/^\uFEFF/, '').split('\r\n')
  }

  const line = (cells: string[]): string => cells.map((cell) => `"${cell}"`).join(',')

  expect(await download(year)).toEqual([line(header), line([`${year}-01-01 12:00`, csv.sale, csv.oneTime, '1000', '170', '830', 'JPY'])])
  expect(await download(year - 1)).toEqual([line(header), line([`${year - 1}-06-15 09:30`, csv.sale, csv.oneTime, '2000', '340', '1660', 'JPY'])])
})

test('口座が使えるユーザーは、マイページ設定に登録済みと出る', async ({ page }) => {
  const user = createUser('sellerdone')
  makeSeller(user.username)
  await login(page, user.username)
  await page.goto('/setting/mypage')
  await expect(sellerRow(page).getByText(mypage.sellerEnabled, { exact: true })).toBeVisible()
})
