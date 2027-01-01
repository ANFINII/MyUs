import { Locator, Page } from '@playwright/test'
import { ui } from './guide'

export const dialogOf = (page: Page): Locator => page.getByRole('dialog')

export const createSeries = async (page: Page, title: string): Promise<void> => {
  await page.goto('/manage/series')
  await page.getByRole('button', { name: ui.manage.button.new, exact: true }).click()
  await dialogOf(page).locator('select').last().selectOption('Blog')
  await dialogOf(page).locator('input').fill(title)
  await dialogOf(page).getByRole('button', { name: ui.action.create, exact: true }).click()
}

export const createPlaylist = async (page: Page, title: string): Promise<void> => {
  await page.goto('/manage/playlist')
  await page.getByRole('button', { name: ui.manage.button.new, exact: true }).click()
  await dialogOf(page).locator('input:not([type="checkbox"])').fill(title)
  await dialogOf(page).getByRole('button', { name: ui.action.create, exact: true }).click()
}
