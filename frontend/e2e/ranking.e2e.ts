import { expect, test } from '@playwright/test'
import { runBackend, ui } from './guide'

const { period, range, empty } = ui.menu.ranking

test('購入ランキングは週間が最初で、期間を切り替えられる', { tag: ['@SRC-08', '@SRC-09'] }, async ({ page }) => {
  runBackend('from tests.e2e.purchase import clear_purchases; clear_purchases()')
  await page.goto('/')
  await page.locator('header [class*="_nav_1_"]').click()
  await page.locator('header').getByText(ui.sideMenu.ranking, { exact: true }).click()
  await expect(page).toHaveURL(/\/menu\/ranking$/)
  const main = page.getByRole('main')
  await expect(main.getByText(range.Weekly)).toBeVisible()
  await expect(main.getByText(empty)).toBeVisible()

  await main.getByText(period.Monthly, { exact: true }).click()
  await expect(main.getByText(range.Monthly)).toBeVisible()

  await main.getByText(period.Yearly, { exact: true }).click()
  await expect(main.getByText(range.Yearly)).toBeVisible()
})
