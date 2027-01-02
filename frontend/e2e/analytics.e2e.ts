import { expect, test } from '@playwright/test'
import { createUser, login, setPlan, ui } from './guide'

test('Premium はアナリティクスを開けて、Standard 以下は開けない', { tag: ['@ANA-01'] }, async ({ page }) => {
  const required = page.getByRole('main').getByText(ui.error.analyticsPlanRequired, { exact: true })
  const cards = page.getByRole('main').locator('[class*="_cards_"]').first()

  for (const plan of ['Free', 'Basic', 'Standard', 'Premium']) {
    const user = createUser('analytics')
    setPlan(user.username, plan)
    await page.context().clearCookies()
    await login(page, user.username)
    await page.goto('/manage/analytics')
    await expect(plan === 'Premium' ? cards : required, plan).toBeVisible()
    await expect(plan === 'Premium' ? required : cards, plan).toHaveCount(0)
  }
})
