import { LyricLine, ParsedLyric } from 'types/internal/media/common'
import { HiresOut } from 'api/schema/media'
import { PlayerColor } from 'utils/constants/enum'
import { PRICE_UNIT } from 'utils/functions/price'

const TIME_TAG = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g
const TIME_INPUT = /^\[?(\d{1,2}):([0-5]\d)(?:[.:](\d{1,3}))?\]?$/

const toSeconds = (minutes: string, seconds: string, fraction: string | undefined): number => Number(minutes) * 60 + Number(seconds) + (fraction ? Number(`0.${fraction}`) : 0)

export const isLightPlayer = (color: PlayerColor): boolean => [PlayerColor.Yellow, PlayerColor.Pink, PlayerColor.White].includes(color)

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

export const flacHires = async (file: File): Promise<HiresOut | undefined> => {
  const bytes = new Uint8Array(await file.slice(0, FLAC_HEADER_SIZE).arrayBuffer())
  if (bytes.length < FLAC_HEADER_SIZE) return undefined
  if (new TextDecoder().decode(bytes.slice(0, 4)) !== 'fLaC') return undefined
  const [b18 = 0, b19 = 0, b20 = 0, b21 = 0] = bytes.slice(18, 22)
  const sampleRate = (b18 << 12) | (b19 << 4) | (b20 >> 4)
  const bitDepth = (((b20 & 0x01) << 4) | (b21 >> 4)) + 1
  return { sampleRate, bitDepth }
}

export const hiresLabel = (hires: HiresOut): string => `${hires.bitDepth}bit / ${hires.sampleRate / 1000}kHz FLAC`

export const hiresError = (hires: HiresOut | undefined, price: number): string => {
  if (!hires || hires.bitDepth !== HIRES_BIT_DEPTH) return 'error.hiresInvalid'
  if (hires.sampleRate < HIRES_SAMPLE_RATE_MIN || hires.sampleRate > HIRES_SAMPLE_RATE_MAX) return 'error.hiresInvalid'
  if (price < HIRES_PRICE_MIN || price > HIRES_PRICE_MAX) return 'error.hiresPriceRange'
  if (price % PRICE_UNIT !== 0) return 'error.priceUnit'
  return ''
}
