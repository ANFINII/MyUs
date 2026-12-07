import { HomeOut } from 'api/schema/media'
import { RelationItemOut } from 'api/schema/media/metadata/relation'
import { CommentType, MediaType } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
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

export const mediaLinkItems = (text: string): MediaLinkItem[] => {
  const items = (text.match(/https?:\/\/\S+/g) ?? []).flatMap((href) => {
    const url = new URL(href, window.location.origin)
    const match = url.origin === window.location.origin ? url.pathname.match(MEDIA_LINK_PATTERN) : null
    const mediaType = Object.values(MediaType).find((type) => mediaPathMap[type] === match?.[1])
    const ulid = match?.[2]
    return mediaType && ulid ? [{ href, mediaType, ulid }] : []
  })
  return items.filter((item, i) => items.findIndex((x) => x.href === item.href) === i).slice(0, MEDIA_LINK_MAX)
}

export const removeMediaLinks = (text: string, items: MediaLinkItem[]): string => items.reduce((acc, item) => acc.replaceAll(item.href, ''), text).trim()

export const relationItems = (media: HomeOut): RelationItemOut[] => {
  const { videos, audios, blogs, comics, pictures, chats } = media
  const items = (mediaType: MediaType, list: { ulid: string; title: string }[]) => list.map((m) => ({ mediaType, ulid: m.ulid, title: m.title }))
  return [
    ...items(MediaType.Video, videos),
    ...items(MediaType.Audio, audios),
    ...items(MediaType.Blog, blogs),
    ...items(MediaType.Comic, comics),
    ...items(MediaType.Picture, pictures),
    ...items(MediaType.Chat, chats),
  ]
}
