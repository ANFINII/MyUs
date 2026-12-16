import { TFunction } from 'i18next'
import { getLocale } from 'lib/i18n'
import { HomeOut } from 'api/schema/media'
import { RelationItemOut } from 'api/schema/media/metadata/relation'
import { CommentType, MediaType } from 'utils/constants/enum'
import { mediaPathMap, pageTitleMap } from 'utils/constants/map'
import { assertUnexpected } from 'utils/functions/common'

export const SKIP_SECONDS = 10

export const formatCount = (count: number): string => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(count)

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

const QUIP_LINK_MAX_LENGTH = 200
const EXTERNAL_TITLE_MAX = 60

export const quipTextLength = (text: string): number => {
  const hrefs = (text.match(/https?:\/\/\S+/g) ?? []).slice(0, MEDIA_LINK_MAX).filter((href) => href.length <= QUIP_LINK_MAX_LENGTH)
  return text.length - hrefs.reduce((sum, href) => sum + href.length, 0)
}

export const externalLinkTitle = (href: string): string => {
  const title = href.replace(/^https?:\/\//, '').replace(/\/$/, '')
  return title.length > EXTERNAL_TITLE_MAX ? `${title.slice(0, EXTERNAL_TITLE_MAX)}…` : title
}

const linkHrefs = (text: string): string[] => text.match(/https?:\/\/\S+/g) ?? []

const parseMediaLink = (href: string): MediaLinkItem | undefined => {
  const url = new URL(href, window.location.origin)
  const match = url.origin === window.location.origin ? url.pathname.match(MEDIA_LINK_PATTERN) : null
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
  const url = new URL(href)
  return url.origin === window.location.origin ? undefined : { href }
}

const PAGE_LINK_PATTERNS = Object.entries(pageTitleMap).map(([path, title]) => ({ title, pattern: new RegExp(`^${path.replace(/\$[^/]+/g, '[^/]+')}/?$`) }))

export interface PageLinkItem {
  href: string
  title: (t: TFunction) => string
  to: string
}

const parsePageLink = (href: string): PageLinkItem | undefined => {
  const url = new URL(href, window.location.origin)
  if (url.origin !== window.location.origin) return undefined
  const locale = getLocale(url.pathname)
  const pathname = locale ? url.pathname.slice(locale.length + 1) || '/' : url.pathname
  const found = PAGE_LINK_PATTERNS.find(({ pattern }) => pattern.test(pathname))
  return found ? { href, title: found.title, to: `${pathname}${url.search}` } : undefined
}

export type LinkItem = { kind: 'media'; item: MediaLinkItem } | { kind: 'page'; item: PageLinkItem } | { kind: 'external'; item: ExternalLinkItem }

export const linkItems = (text: string): LinkItem[] => {
  const items = linkHrefs(text).flatMap((href): LinkItem[] => {
    const media = parseMediaLink(href)
    if (media) return [{ kind: 'media', item: media }]
    const page = parsePageLink(href)
    if (page) return [{ kind: 'page', item: page }]
    const external = parseExternalLink(href)
    return external ? [{ kind: 'external', item: external }] : []
  })
  return items.filter((x, i) => items.findIndex((y) => y.item.href === x.item.href) === i).slice(0, MEDIA_LINK_MAX)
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
