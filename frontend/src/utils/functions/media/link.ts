import { messageLinkUlid } from 'utils/functions/media/chat'
import { MEDIA_LINK_MAX, linkHrefs, mediaLinkItems, parseExternalLink, parsePageLink } from 'utils/functions/media/common'

const ULID_LENGTH = 26

export type LinkKind = 'media' | 'message' | 'page' | 'external'

export const linkKind = (href: string): LinkKind | undefined => {
  const media = mediaLinkItems(href)[0]
  if (media && media.href === href && media.ulid.length === ULID_LENGTH) return 'media'
  if (messageLinkUlid(href).length === ULID_LENGTH) return 'message'
  if (parsePageLink(href)) return 'page'
  return parseExternalLink(href) ? 'external' : undefined
}

export const cardHrefs = (text: string): string[] => {
  const hrefs = linkHrefs(text).filter((href) => linkKind(href))
  return hrefs.filter((href, i) => hrefs.indexOf(href) === i).slice(0, MEDIA_LINK_MAX)
}
