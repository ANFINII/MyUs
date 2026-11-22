import { Hires } from 'types/internal/media/output'

export const formatCount = (count: number, locale: string): string => new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(count)

const HEADING = 'h1, h2, h3'

export interface TocHeading {
  id: string
  level: number
  text: string
}

interface TocArticle {
  richtext: string
  paidText: string
  headings: TocHeading[]
}

export const buildToc = (richtext: string, paidText: string): TocArticle => {
  const headings: TocHeading[] = []
  const parser = new DOMParser()

  const addHeadingIds = (html: string): string => {
    const doc = parser.parseFromString(html, 'text/html')
    doc.body.querySelectorAll(HEADING).forEach((element) => {
      const text = element.textContent?.trim() ?? ''
      if (text === '') return
      const id = `section-${headings.length + 1}`
      element.id = id
      headings.push({ id, level: Number(element.tagName.slice(1)), text })
    })
    return doc.body.innerHTML
  }

  return { richtext: addHeadingIds(richtext), paidText: addHeadingIds(paidText), headings }
}

const COPY_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16" width="14" height="14" data-icon="copy"><path fill-rule="evenodd" d="M4 2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1zM2 5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-1h1v1a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h1v1z"/></svg>'
const CHECK_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16" width="14" height="14" data-icon="check"><path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0"/></svg>'

export const decorateCodeBlocks = (html: string, copyLabel: string): string => {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.body.querySelectorAll('pre').forEach((pre) => {
    const block = doc.createElement('div')
    block.setAttribute('data-code-block', '')
    const button = doc.createElement('button')
    button.type = 'button'
    button.title = copyLabel
    button.setAttribute('aria-label', copyLabel)
    button.setAttribute('data-code-copy', '')
    button.innerHTML = COPY_ICON + CHECK_ICON
    pre.replaceWith(block)
    block.append(button, pre)
  })
  return doc.body.innerHTML
}

export const addHeadingLinks = (html: string, linkLabel: string): string => {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.body.querySelectorAll('h1[id], h2[id], h3[id]').forEach((heading) => {
    const button = doc.createElement('button')
    button.type = 'button'
    button.title = linkLabel
    button.setAttribute('aria-label', linkLabel)
    button.setAttribute('data-heading-link', '')
    button.innerHTML = '<span data-icon="hash">#</span>' + CHECK_ICON
    heading.append(button)
  })
  return doc.body.innerHTML
}

const TIME_TAG = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g
const TIME_INPUT = /^\[?(\d{1,2}):([0-5]\d)(?:[.:](\d{1,3}))?\]?$/

export interface LyricLine {
  time: number
  text: string
}

interface ParsedLyric {
  isSynced: boolean
  lines: LyricLine[]
}

const toSeconds = (minutes: string, seconds: string, fraction: string | undefined): number => Number(minutes) * 60 + Number(seconds) + (fraction ? Number(`0.${fraction}`) : 0)

export const parseLyric = (lyric: string): ParsedLyric => {
  const rows = lyric.split(/\r?\n/)
  const synced = rows.flatMap((row) => {
    const text = row.replace(TIME_TAG, '').trim()
    return [...row.matchAll(TIME_TAG)].map((m) => ({ time: toSeconds(m[1] ?? '0', m[2] ?? '0', m[3]), text }))
  })
  if (synced.length === 0) return { isSynced: false, lines: rows.map((text) => ({ time: -1, text })) }
  return { isSynced: true, lines: synced.sort((a, b) => a.time - b.time) }
}

export const activeLyricIndex = (lines: LyricLine[], currentTime: number): number => {
  let index = -1
  lines.forEach((line, i) => {
    if (line.time <= currentTime) index = i
  })
  return index
}

export const toLyricRows = (lyric: string): LyricLine[] =>
  lyric.split(/\r?\n/).map((row) => {
    const tag = [...row.matchAll(TIME_TAG)][0]
    const time = tag ? toSeconds(tag[1] ?? '0', tag[2] ?? '0', tag[3]) : -1
    return { time, text: row.replace(TIME_TAG, '').trim() }
  })

export const formatLyricTime = (time: number): string => {
  const minutes = Math.floor(time / 60)
  const seconds = time - minutes * 60
  return `${String(minutes).padStart(2, '0')}:${seconds.toFixed(2).padStart(5, '0')}`
}

export const parseLyricTime = (value: string): number | undefined => {
  const m = value.trim().match(TIME_INPUT)
  return m ? toSeconds(m[1] ?? '0', m[2] ?? '0', m[3]) : undefined
}

export const buildLyric = (rows: LyricLine[]): string => rows.map((row) => (row.time >= 0 ? `[${formatLyricTime(row.time)}]${row.text}` : row.text)).join('\n')

const FLAC_HEADER_SIZE = 42
const HIRES_BIT_DEPTH = 24
const HIRES_SAMPLE_RATE_MIN = 48000
const HIRES_SAMPLE_RATE_MAX = 192000
const HIRES_PRICE_MIN = 300
const HIRES_PRICE_MAX = 5000

export const flacHires = async (file: File): Promise<Hires | null> => {
  const bytes = new Uint8Array(await file.slice(0, FLAC_HEADER_SIZE).arrayBuffer())
  if (bytes.length < FLAC_HEADER_SIZE) return null
  if (new TextDecoder().decode(bytes.slice(0, 4)) !== 'fLaC') return null
  const [b18 = 0, b19 = 0, b20 = 0, b21 = 0] = bytes.slice(18, 22)
  const sampleRate = (b18 << 12) | (b19 << 4) | (b20 >> 4)
  const bitDepth = (((b20 & 0x01) << 4) | (b21 >> 4)) + 1
  return { sampleRate, bitDepth }
}

export const hiresLabel = (hires: Hires): string => `${hires.bitDepth}bit / ${hires.sampleRate / 1000}kHz`

export const hiresError = (hires: Hires | null, price: number): string => {
  if (hires === null || hires.bitDepth !== HIRES_BIT_DEPTH) return 'error.hiresInvalid'
  if (hires.sampleRate < HIRES_SAMPLE_RATE_MIN || hires.sampleRate > HIRES_SAMPLE_RATE_MAX) return 'error.hiresInvalid'
  if (price < HIRES_PRICE_MIN || price > HIRES_PRICE_MAX) return 'error.hiresPriceRange'
  return ''
}

const VOLUME_KEY = 'media_volume'
const DEFAULT_VOLUME = 0.5

export const getVolume = (): number => {
  try {
    const value = localStorage.getItem(VOLUME_KEY)
    if (value === null) return DEFAULT_VOLUME
    const volume = Number(value)
    return Number.isFinite(volume) && volume >= 0 && volume <= 1 ? volume : DEFAULT_VOLUME
  } catch {
    return DEFAULT_VOLUME
  }
}

export const saveVolume = (volume: number): void => {
  try {
    localStorage.setItem(VOLUME_KEY, String(volume))
  } catch {
    return
  }
}

export const gainVolume = (volume: number, gain: number): number => volume * Math.pow(10, gain / 20)
