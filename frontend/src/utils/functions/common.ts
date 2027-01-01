import { ParsedUrlQuery } from 'querystring'
import { TFunction } from 'i18next'
import { FilterItem, Option } from 'types/internal/common'
import { AnalyticsCompareIn, AnalyticsIn } from 'api/schema/analytics'
import { ChannelOut } from 'api/schema/channel'
import { SearchIn } from 'api/schema/common'
import { HomeOut, RankingIn } from 'api/schema/media'
import { WatchHistoryIn } from 'api/schema/media/collection/watchHistory'
import { QuipOut } from 'api/schema/quip'
import { FollowSearchIn } from 'api/schema/user/follow'
import { AdType, AnalyticsCompareMetric, AnalyticsPeriod, FollowSort, MediaColumn, MediaPeriod, MediaSort, MediaType, QuipTab, RankingPeriod, VideoType } from 'utils/constants/enum'
import { GuideKey } from 'utils/constants/guide'

export const PAGE_SIZE = 50
export const QUIP_PAGE_SIZE = 100
export const QUIP_TEXT_MAX = 300
export const quipParams = { limit: QUIP_PAGE_SIZE, offset: 0 }
export const QUIP_IMAGE_MAX = 4
export const QUIP_IMAGE_MAX_HEIGHT = 480
export const QUIP_MEDIA_PAGE_SIZE = 20
export const MEDIA_TITLE_MAX = 100
export const MEDIA_SORTS = [MediaSort.Latest, MediaSort.Recommend]
export const HOME_SORTS = [MediaSort.Recommend, MediaSort.Latest, MediaSort.Trending]
export const WATCH_MEDIA_TYPES = [MediaType.Video, MediaType.Audio]

const SIDEBAR_KEY = 'sidebar'
const MEDIA_ASIDE_KEY = 'mediaAside'

export const getStorage = (key: string): string | undefined => {
  try {
    return localStorage.getItem(key) ?? undefined
  } catch {
    return undefined
  }
}

export const saveStorage = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value)
  } catch {
    return
  }
}

export const getIsSideBar = (): boolean => getStorage(SIDEBAR_KEY) !== 'false'

export const saveIsSideBar = (isSideBar: boolean): void => saveStorage(SIDEBAR_KEY, String(isSideBar))

export const getIsMediaAside = (): boolean => getStorage(MEDIA_ASIDE_KEY) !== 'false'

export const saveIsMediaAside = (isAside: boolean): void => saveStorage(MEDIA_ASIDE_KEY, String(isAside))

export const metaTitle = (title?: string, name?: string): string => [title, name].filter(Boolean).join(' | ')

export const searchPathname = (pathname: string): string => pathname.match(/^\/media\/[^/]+|^\/quip/)?.[0] ?? pathname

export const searchParams = (query: ParsedUrlQuery): { search?: string } => ({
  search: typeof query.search === 'string' && query.search ? query.search : undefined,
})

const boolParam = (value: unknown): boolean | undefined => (value === 'true' ? true : value === 'false' ? false : undefined)

const mediaFilterParams = (query: ParsedUrlQuery): Pick<SearchIn, 'category' | 'period' | 'isSubscribed' | 'isPaid' | 'isLimited'> => {
  const category = typeof query.category === 'string' && query.category ? query.category : undefined
  const period = Object.values(MediaPeriod).find((value) => value === query.period)
  return { category, period, isSubscribed: boolParam(query.subscribed), isPaid: boolParam(query.paid), isLimited: boolParam(query.limited) }
}

export const sortFilter = (t: TFunction, value: string, sorts: (MediaSort | FollowSort)[]): FilterItem => ({
  key: 'sort',
  label: t('action.sort'),
  value,
  options: sorts.map((sort) => ({ label: t(`sort.${sort}`), value: sort })),
})

export const selectFilter = (t: TFunction, key: string, label: string, value: unknown, options: Option[]): FilterItem => ({
  key,
  label,
  value: String(value ?? ''),
  options: [{ label: t('filter.all'), value: '' }, ...options],
})

export const followParams = (query: ParsedUrlQuery): FollowSearchIn => {
  const sort = Object.values(FollowSort).find((value) => value === query.sort) ?? FollowSort.Latest
  const { search, limit, offset } = pageParams(query)
  return { search, sort, limit, offset, isMutual: boolParam(query.mutual) }
}

export const homeParams = (query: ParsedUrlQuery): SearchIn => {
  const sort = HOME_SORTS.find((value) => value === query.sort) ?? MediaSort.Recommend
  return { ...searchParams(query), ...mediaFilterParams(query), sort }
}

export const pageParams = (query: ParsedUrlQuery): { search?: string; limit: number; offset: number; page: number } => {
  const { search } = searchParams(query)
  const raw = typeof query.page === 'string' ? Number(query.page) : 1
  const page = Number.isInteger(raw) && raw > 0 ? raw : 1
  return { search, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE, page }
}

export const quipTab = (query: ParsedUrlQuery, isActive: boolean): QuipTab => {
  const tab = Object.values(QuipTab).find((value) => value === query.tab)
  if (isActive) return tab ?? QuipTab.Follow
  return tab === QuipTab.New ? QuipTab.New : QuipTab.Trend
}

export const pinQuips = (quips: QuipOut[], ulid: string, pinnedAt?: Date): QuipOut[] => {
  const authorUlid = quips.find((quip) => quip.ulid === ulid)?.author.ulid
  return quips.map((quip) => {
    if (quip.ulid === ulid) return { ...quip, pinnedAt }
    return pinnedAt && quip.author.ulid === authorUlid ? { ...quip, pinnedAt: undefined } : quip
  })
}

export const quipHashtag = (query: ParsedUrlQuery): string => (typeof query.hashtag === 'string' ? query.hashtag : '')

export const quipSearch = (query: ParsedUrlQuery): string => searchParams(query).search ?? ''

const QUIP_HASHTAG_PATTERN = /#([^\s#]+)/g
const QUIP_HASHTAG_ALLOWED = /^[ぁ-んァ-ヶー一-龯a-zA-Z]+$/
const QUIP_HASHTAG_MAX = 30

export interface QuipPoster {
  name: string
  avatar: string
  channelUlid?: string
}

export const quipPoster = (quip: QuipOut): QuipPoster => {
  const { author, channel } = quip
  return channel ? { name: channel.name, avatar: channel.avatar, channelUlid: channel.ulid } : { name: author.nickname, avatar: author.avatar }
}

export const squeezeBlankLines = (text: string): string => text.replace(/(?:\r\n|\r|\n)(?:[^\S\r\n]*(?:\r\n|\r|\n)){2,}/g, '\n\n')

export interface QuipTextPart {
  text: string
  hashtag?: string
}

export const quipTextParts = (text: string): QuipTextPart[] => {
  const parts: QuipTextPart[] = []
  let last = 0
  for (const m of text.matchAll(QUIP_HASHTAG_PATTERN)) {
    const name = (m[1] ?? '').toLowerCase()
    if (name.length > QUIP_HASHTAG_MAX || !QUIP_HASHTAG_ALLOWED.test(name)) continue
    if (m.index > last) parts.push({ text: text.slice(last, m.index) })
    parts.push({ text: m[0], hashtag: name })
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push({ text: text.slice(last) })
  return parts
}

export const splitTailHashtags = (text: string): { bodyParts: QuipTextPart[]; tags: QuipTextPart[] } => {
  const parts = quipTextParts(text)
  const start = parts.findLastIndex((part) => !part.hashtag && part.text.trim()) + 1
  const bodyParts = parts.slice(0, start).map((part, i) => (i === start - 1 && !part.hashtag ? { text: part.text.trimEnd() } : part))
  return { bodyParts, tags: parts.slice(start).filter((part) => part.hashtag) }
}

export const mediaParams = (query: ParsedUrlQuery): SearchIn & { sort: MediaSort } => {
  const { search, limit, offset } = pageParams(query)
  const sort = MEDIA_SORTS.find((value) => value === query.sort) ?? MediaSort.Latest
  return { ...mediaFilterParams(query), search, sort, limit, offset }
}

export const VIDEO_TYPES: VideoType[] = [VideoType.Normal, VideoType.Live, VideoType.Short]

export const meParams = (query: ParsedUrlQuery): { channel?: string; category?: string; column?: MediaColumn; isAsc?: boolean; isLimited?: boolean; isPublished?: boolean } => {
  const channel = typeof query.channel === 'string' && query.channel ? query.channel : undefined
  const category = typeof query.category === 'string' && query.category ? query.category : undefined
  const column = Object.values(MediaColumn).find((value) => value === query.column)
  return { channel, category, column, isAsc: boolParam(query.asc), isLimited: boolParam(query.limited), isPublished: boolParam(query.published) }
}

export const adTypeParam = (query: ParsedUrlQuery): AdType | undefined => Object.values(AdType).find((value) => value === query.type)

export const videoTypeParam = (query: ParsedUrlQuery): VideoType => {
  return VIDEO_TYPES.find((value) => value === query.type) ?? VideoType.Normal
}

export const watchHistoryParams = (query: ParsedUrlQuery): WatchHistoryIn & { page: number } => {
  const mediaType = Object.values(MediaType).find((value) => value === query.mediaType)
  const { limit, offset, page } = pageParams(query)
  return { mediaType, limit, offset, page }
}

export const RANKING_MEDIA_TYPES = [MediaType.Audio, MediaType.Blog, MediaType.Comic, MediaType.Picture]

export const rankingParams = (query: ParsedUrlQuery): RankingIn => {
  const period = Object.values(RankingPeriod).find((value) => value === query.period) ?? RankingPeriod.Weekly
  const mediaType = RANKING_MEDIA_TYPES.find((value) => value === query.mediaType)
  return { period, mediaType }
}

export const analyticsParams = (query: ParsedUrlQuery): AnalyticsIn => {
  const period = Object.values(AnalyticsPeriod).find((value) => value === query.period) ?? AnalyticsPeriod.Month
  const mediaType = Object.values(MediaType).find((value) => value === query.mediaType)
  const isDate = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  if (isDate(query.countedFrom) && isDate(query.countedTo)) return { period, mediaType, countedFrom: query.countedFrom, countedTo: query.countedTo }
  return { period, mediaType }
}

export const analyticsCompareParams = (query: ParsedUrlQuery): AnalyticsCompareIn => {
  const metric = Object.values(AnalyticsCompareMetric).find((value) => value === query.metric) ?? AnalyticsCompareMetric.View
  return { metric }
}

export const sumEvery = (values: number[], size: number): number[] => {
  return Array.from({ length: Math.ceil(values.length / size) }, (_, i) => values.slice(i * size, (i + 1) * size).reduce((sum, value) => sum + value, 0))
}

export const cumulativeSum = (values: number[]): number[] => {
  let total = 0
  return values.map((value) => (total += value))
}

export const capitalize = (str: string): string => {
  if (!str) return str
  return str.charAt(0).toUpperCase() + str.slice(1)
}

export const assertUnexpected = (value: unknown): never => {
  throw new Error(`Unexpected value: ${value}`)
}

export const shuffleItems = <T>(items: T[]): T[] => {
  const ret = [...items]
  for (let i = ret.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = ret[i] as T
    ret[i] = ret[j] as T
    ret[j] = tmp
  }
  return ret
}

export const mediaCount = (media: HomeOut): number => {
  const { videos, audios, blogs, comics, pictures, chats } = media
  return videos.length + audios.length + blogs.length + comics.length + pictures.length + chats.length
}

export const pathMediaName = (pathname: string): string => capitalize(pathname.split('/')[2] ?? '')

export const selectChannelUlid = (channels: ChannelOut[], ulid?: string): string => {
  return (channels.find((c) => c.ulid === ulid) ?? channels.find((c) => c.isDefault))?.ulid ?? ''
}

const AI_ANALYTICS_HEADS = ['気づき', '次にやるとよいこと']

export const aiAnalyticsSections = (text: string): { head: string; items: string[] }[] => {
  const sections: { head: string; items: string[] }[] = []
  for (const line of text.split('\n').map((l) => l.trim())) {
    if (line === '') continue
    const head = line.replace(/^[#*【[\s]+|[】\]:：*\s]+$/g, '')
    if (AI_ANALYTICS_HEADS.includes(head)) {
      sections.push({ head, items: [] })
      continue
    }
    sections.at(-1)?.items.push(line.replace(/^[-・*•]\s*/, ''))
  }
  return sections
}

export const guidePath = (key: GuideKey): string => `/menu/guide/${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`
