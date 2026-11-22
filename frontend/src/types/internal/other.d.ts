export type RepeatMode = 'off' | 'all' | 'one'

export interface ErrorOut {
  message: string
}

export interface Option {
  label: string
  value: string
}

export interface MetaType {
  description?: string
  url?: string
  locale?: string
  siteName?: string
  canonical?: string
}

export interface ToastType {
  content?: string
  isError?: boolean
  isToast?: boolean
  setIsToast?: React.Dispatch<React.SetStateAction<boolean>>
}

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
