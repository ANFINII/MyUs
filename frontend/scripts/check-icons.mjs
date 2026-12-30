import { readFileSync, readdirSync } from 'node:fs'

const ICON_DIR = 'src/components/parts/Icon'
const BOOTSTRAP_DIR = 'node_modules/bootstrap-icons/icons'
const ORIGINAL = ['Theater', 'Note', 'Badge', 'Layers', 'CheckBox', 'Hires', 'SkipTrack', 'FilterLeft', 'Repost', 'Sort']

const shape = (svg) =>
  [...svg.matchAll(/\sd="([^"]+)"/g)]
    .map((m) => m[1].replace(/\s+/g, ' ').trim())
    .sort()
    .join('|')

const official = new Set(readdirSync(BOOTSTRAP_DIR).map((file) => shape(readFileSync(`${BOOTSTRAP_DIR}/${file}`, 'utf8'))))

const errors = readdirSync(ICON_DIR)
  .filter((file) => file.endsWith('.tsx') && !ORIGINAL.includes(file.replace('.tsx', '')))
  .flatMap((file) => {
    const svgs = readFileSync(`${ICON_DIR}/${file}`, 'utf8').match(/<svg[\s\S]*?<\/svg>/g) ?? []
    return svgs.filter((svg) => !official.has(shape(svg))).map(() => `${ICON_DIR}/${file}: Bootstrap Icons の形と違う。独自にするなら scripts/check-icons.mjs の ORIGINAL に足す`)
  })

if (errors.length > 0) {
  console.error(errors.join('\n'))
  process.exit(1)
}
