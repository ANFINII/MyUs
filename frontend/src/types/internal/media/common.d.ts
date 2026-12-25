import { AudioOut } from 'api/schema/media'
export type RepeatMode = 'off' | 'all' | 'one'

export type AudioTrack = Pick<AudioOut, 'ulid' | 'title' | 'thumbnail' | 'audio' | 'gain' | 'channel'>

export interface TocHeading {
  id: string
  level: number
  text: string
}

export interface TocArticle {
  richtext: string
  paidText: string
  headings: TocHeading[]
}

export interface LyricLine {
  time: number
  text: string
}

export interface ParsedLyric {
  isSynced: boolean
  lines: LyricLine[]
}

export interface SceneThumbnail {
  url: string
  startTime: number
  endTime: number
  width: number
  height: number
  coords: { x: number; y: number }
}

export interface ImageItem {
  key: string
  src: string
  thumbnail?: string
  file?: File
}
