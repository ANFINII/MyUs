import { execFileSync } from 'node:child_process'
import { appendFileSync, copyFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { BACKEND_DIR, UV } from './env'
import { createUser, login, makeSeller, ui } from './guide'
import { createButton, fillPicture, makePictureImage, submitPicture } from './post-picture'

const python = (code: string, ...args: string[]): string => execFileSync(UV, ['run', 'python', '-c', code, ...args], { cwd: BACKEND_DIR, encoding: 'utf8', stdio: 'pipe' })

const colors = ['red', 'green', 'blue', 'yellow', 'white']

test('画像を5枚投稿する', { tag: ['@PIC-01'] }, async ({ page }, testInfo) => {
  const title = `画像の確かめ ${Date.now()}`
  await login(page, createUser('picture').username)
  await fillPicture(
    page,
    testInfo,
    title,
    colors.map((color) => makePictureImage(testInfo, color, color)),
  )
  const ulid = await submitPicture(page)
  await page.goto('/manage/picture')
  await expect(page.getByRole('main').getByRole('row').filter({ has: page.getByText(title, { exact: true }) })).toHaveCount(1)
  await page.goto(`/media/picture/${ulid}`)
  await expect(page.getByRole('main').locator('[class*="_counter_"]')).toHaveText(/^1\s*\/\s*6$/)
})

test('6枚目は足せない', async ({ page }, testInfo) => {
  await login(page, createUser('picturemax').username)
  await fillPicture(
    page,
    testInfo,
    '6枚目の確かめ',
    [...colors, 'gray'].map((color) => makePictureImage(testInfo, color, color)),
  )
  await expect(page.getByTitle(ui.action.remove, { exact: true })).toHaveCount(5)
  await expect(page.getByRole('button', { name: ui.manage.form.imageAdd, exact: true })).toHaveCount(0)
  await expect(page.getByText(ui.manage.form.imageHint, { exact: true })).toBeVisible()
})

test('30MB を超える画像は上げられない', { tag: ['@PIC-03'] }, async ({ page }, testInfo) => {
  test.setTimeout(120_000)
  const title = `大きい画像の確かめ ${Date.now()}`
  const large = testInfo.outputPath('large.jpg')
  copyFileSync(makePictureImage(testInfo, 'small', 'red'), large)
  appendFileSync(large, Buffer.alloc(30 * 1024 * 1024))
  await login(page, createUser('picturelarge').username)
  await fillPicture(page, testInfo, title, [large])
  await createButton(page).click()
  await expect(page.getByText(ui.error.fileTooLarge, { exact: true }).first()).toBeVisible()
  await expect(page).toHaveURL(/\/manage\/picture\/create$/)
  await page.goto('/manage/picture')
  await expect(page.getByRole('main').getByText(title, { exact: true })).toHaveCount(0)
})

test('撮影場所の情報は消えて、向きは残る', { tag: ['@PIC-04'] }, async ({ page }, testInfo) => {
  test.setTimeout(120_000)
  const source = testInfo.outputPath('gps.jpg')

  const write = `
import sys
from PIL import Image
exif = Image.Exif()
exif[0x0112] = 6
exif[0x010F] = "TestCamera"
exif.get_ifd(0x8825).update({1: "N", 2: (35.0, 40.0, 0.0), 3: "E", 4: (139.0, 45.0, 0.0)})
Image.new("RGB", (640, 360), "red").save(sys.argv[1], exif=exif)
`

  const read = `
import io, json, sys, zipfile
from PIL import Image
def info(data):
    exif = Image.open(io.BytesIO(data)).getexif()
    return {"tags": sorted(exif.keys()), "orientation": exif.get(0x0112), "gps": len(exif.get_ifd(0x8825))}
if sys.argv[1].endswith(".zip"):
    archive = zipfile.ZipFile(sys.argv[1])
    print(json.dumps([info(archive.read(name)) for name in archive.namelist()]))
else:
    print(json.dumps([info(open(sys.argv[1], "rb").read())]))
`

  python(write, source)
  expect(JSON.parse(python(read, source))[0].gps).toBeGreaterThan(0)

  const seller = createUser('pictureseller')
  makeSeller(seller.username)
  await login(page, seller.username)
  await fillPicture(page, testInfo, '撮影場所の確かめ', [source])
  await page.getByText(ui.manage.form.sale, { exact: true }).locator('..').locator('[class*="_toggle_"]').click()
  await page.locator('input[name="price"]').fill('300')
  const ulid = await submitPicture(page)

  await page.goto(`/media/picture/${ulid}`)
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: ui.action.download, exact: true }).click()
  const zip = testInfo.outputPath('original.zip')
  await (await downloading).saveAs(zip)
  expect(JSON.parse(python(read, zip))).toEqual([{ tags: [0x0112], orientation: 6, gps: 0 }])
})
