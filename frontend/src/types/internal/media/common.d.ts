export type RepeatMode = 'off' | 'all' | 'one'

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
