import { readFileSync, readdirSync, writeFileSync } from 'node:fs'

const IMAGE_DIR = 'public/image/guide'
const SIZE_FILE = 'src/utils/constants/guideImage.json'
const NOT_SIZE_MARKERS = [0xc4, 0xc8, 0xcc]

const jpegSize = (path) => {
  const data = readFileSync(path)
  let offset = 2

  while (offset < data.length) {
    const marker = data[offset + 1]

    if (marker >= 0xc0 && marker <= 0xcf && !NOT_SIZE_MARKERS.includes(marker)) {
      return { width: data.readUInt16BE(offset + 7), height: data.readUInt16BE(offset + 5) }
    }

    offset += 2 + data.readUInt16BE(offset + 2)
  }

  throw new Error(`${path}: JPEG の大きさを読めない`)
}

const lines = readdirSync(IMAGE_DIR)
  .filter((file) => file.endsWith('.jpg'))
  .sort()
  .map((file) => {
    const { width, height } = jpegSize(`${IMAGE_DIR}/${file}`)
    return `  "${file.replace('.jpg', '')}": { "width": "${width}", "height": "${height}" }`
  })

const source = `{\n${lines.join(',\n')}\n}\n`

if (process.argv.includes('--write')) {
  writeFileSync(SIZE_FILE, source)
} else if (readFileSync(SIZE_FILE, 'utf8') !== source) {
  console.error(`${SIZE_FILE}: ${IMAGE_DIR} の画像の大きさと違う。node scripts/check-guide-images.mjs --write で書き出し直す`)
  process.exit(1)
}
