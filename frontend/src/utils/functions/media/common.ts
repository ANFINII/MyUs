import { TFunction } from 'i18next'
import { getLocale } from 'lib/i18n'
import { HomeOut } from 'api/schema/media'
import { CommentOut } from 'api/schema/media/interaction/comment'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { RelationItemOut } from 'api/schema/media/metadata/relation'
import { CommentSort, CommentType, MediaType } from 'utils/constants/enum'
import { mediaPathMap, pageTitleMap } from 'utils/constants/map'
import { assertUnexpected, getStorage, saveStorage } from 'utils/functions/common'
import { toDate } from 'utils/functions/datetime'
import { parseUrl } from 'utils/functions/validation'

export const parseHtml = (html: string): Document => new DOMParser().parseFromString(html, 'text/html')

export const categoryName = (category: CategoryOut, language: string): string => (language === 'ja' ? category.jpName : category.enName)

export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp'

export const SKIP_SECONDS = 10

export const getPlayerTime = (): number => Math.floor(document.querySelector<HTMLMediaElement>('[data-player]')?.currentTime ?? 0)

export const parseStartTime = (value: string): number => {
  const time = Math.floor(Number(value))
  return Number.isFinite(time) && time > 0 ? time : 0
}

export const isMemberLocked = (media: { isLimited: boolean; mediaUser: { isMember: boolean } }): boolean => media.isLimited && !media.mediaUser.isMember

const NEW_MS = 24 * 60 * 60 * 1000

export const isNewMedia = (publishedAt: Date): boolean => {
  const elapsed = toDate().getTime() - toDate(publishedAt).getTime()
  return elapsed >= 0 && elapsed < NEW_MS
}

export const formatCount = (count: number): string => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(count)

const VOLUME_KEY = 'media_volume'
const DEFAULT_VOLUME = 0.5

export const getVolume = (): number => {
  const volume = Number(getStorage(VOLUME_KEY) ?? DEFAULT_VOLUME)
  return Number.isFinite(volume) && volume >= 0 && volume <= 1 ? volume : DEFAULT_VOLUME
}

export const saveVolume = (volume: number): void => saveStorage(VOLUME_KEY, String(volume))

const HIRES_KEY = 'media_hires'

export const getIsHires = (): boolean => getStorage(HIRES_KEY) !== 'false'

export const saveIsHires = (isHires: boolean): void => saveStorage(HIRES_KEY, String(isHires))

export const gainVolume = (volume: number, gain: number): number => volume * Math.pow(10, gain / 20)

export const sortComments = (comments: CommentOut[], sort: CommentSort): CommentOut[] => {
  const time = (comment: CommentOut) => toDate(comment.createdAt).getTime()
  const pin = (a: CommentOut, b: CommentOut) => Number(!!b.pinnedAt) - Number(!!a.pinnedAt)
  switch (sort) {
    case CommentSort.Popular:
      return [...comments].sort((a, b) => pin(a, b) || b.likeCount - a.likeCount || time(b) - time(a))
    case CommentSort.Latest:
      return [...comments].sort((a, b) => pin(a, b) || time(b) - time(a))
    case CommentSort.Oldest:
      return [...comments].sort((a, b) => pin(a, b) || time(a) - time(b))
    default:
      return assertUnexpected(sort)
  }
}

export const commentTypeNameEnum = (typeName: string): CommentType => {
  switch (typeName) {
    case CommentType.Video:
      return CommentType.Video
    case CommentType.Audio:
      return CommentType.Audio
    case CommentType.Blog:
      return CommentType.Blog
    case CommentType.Comic:
      return CommentType.Comic
    case CommentType.Picture:
      return CommentType.Picture
    default:
      return assertUnexpected(typeName)
  }
}

export const MEDIA_LINK_MAX = 3
const MEDIA_LINK_PATTERN = new RegExp(`/media/(${Object.values(mediaPathMap).join('|')})/([^/]+)$`)

export interface MediaLinkItem {
  href: string
  mediaType: MediaType
  ulid: string
}

const QUIP_LINK_MAX_LENGTH = 500
const EXTERNAL_TITLE_MAX = 60

export const quipTextLength = (text: string): number => {
  const hrefs = linkHrefs(text).slice(0, MEDIA_LINK_MAX)
  const removed = hrefs.reduce((acc, href) => acc.replace(href, href.slice(QUIP_LINK_MAX_LENGTH)), text)
  return removed.trim().length
}

export const externalLinkTitle = (href: string): string => {
  const title = href.replace(/^https?:\/\//, '').replace(/\/$/, '')
  return title.length > EXTERNAL_TITLE_MAX ? `${title.slice(0, EXTERNAL_TITLE_MAX)}…` : title
}

export const linkHrefs = (text: string): string[] => text.match(/https?:\/\/\S+/g) ?? []

const parseMediaLink = (href: string): MediaLinkItem | undefined => {
  const url = parseUrl(href, window.location.origin)
  const match = url?.origin === window.location.origin ? url.pathname.match(MEDIA_LINK_PATTERN) : null
  const mediaType = Object.values(MediaType).find((type) => mediaPathMap[type] === match?.[1])
  const ulid = match?.[2]
  return mediaType && ulid ? { href, mediaType, ulid } : undefined
}

export const mediaLinkItems = (text: string): MediaLinkItem[] => {
  const items = linkHrefs(text).flatMap((href) => parseMediaLink(href) ?? [])
  return items.filter((item, i) => items.findIndex((x) => x.href === item.href) === i).slice(0, MEDIA_LINK_MAX)
}

export interface ExternalLinkItem {
  href: string
}

export const parseExternalLink = (href: string): ExternalLinkItem | undefined => {
  if (!/^https?:\/\/\S+$/.test(href)) return undefined
  const url = parseUrl(href)
  return !url || url.origin === window.location.origin ? undefined : { href }
}

const PAGE_LINK_PATTERNS = Object.entries(pageTitleMap).map(([path, title]) => ({ title, pattern: new RegExp(`^${path.replace(/\$[^/]+/g, '[^/]+')}/?$`) }))

export interface PageLinkItem {
  href: string
  title: (t: TFunction) => string
  to: string
}

export const parsePageLink = (href: string): PageLinkItem | undefined => {
  const url = parseUrl(href, window.location.origin)
  if (url?.origin !== window.location.origin) return undefined
  const locale = getLocale(url.pathname)
  const pathname = locale ? url.pathname.slice(locale.length + 1) || '/' : url.pathname
  const found = PAGE_LINK_PATTERNS.find(({ pattern }) => pattern.test(pathname))
  return found ? { href, title: found.title, to: `${pathname}${url.search}` } : undefined
}

export const removeMediaLinks = (text: string, items: { href: string }[]): string =>
  [...items]
    .sort((a, b) => b.href.length - a.href.length)
    .reduce((acc, item) => acc.replaceAll(item.href, ''), text)
    .trim()

export const relationItems = (media: HomeOut): (RelationItemOut & { thumbnail: string; channelName: string; createdAt: Date })[] => {
  const { videos, audios, blogs, comics, pictures, chats } = media

  const items = (mediaType: MediaType, list: { ulid: string; title: string; thumbnail: string; createdAt: Date; channel: { name: string } }[]) =>
    list.map((m) => ({ mediaType, ulid: m.ulid, title: m.title, thumbnail: m.thumbnail, createdAt: m.createdAt, channelName: m.channel.name }))

  return [
    ...items(MediaType.Video, videos),
    ...items(MediaType.Audio, audios),
    ...items(MediaType.Blog, blogs),
    ...items(MediaType.Comic, comics),
    ...items(MediaType.Picture, pictures),
    ...items(MediaType.Chat, chats),
  ]
}
