import { getLocale } from 'lib/i18n'
import { ChatSound } from 'utils/constants/enum'
import { ExternalLinkItem, MediaLinkItem, mediaLinkItems, parseExternalLink } from 'utils/functions/media/common'

const NAV_WIDTH_KEY = 'chat_nav_width'
const THREAD_WIDTH_KEY = 'chat_thread_width'
const SOUND_KEY = 'chat_sound'

const getWidth = (key: string): number | undefined => {
  try {
    const value = localStorage.getItem(key)
    if (value === null) return undefined
    const width = Number(value)
    return Number.isFinite(width) && width > 0 ? width : undefined
  } catch {
    return undefined
  }
}

const saveWidth = (key: string, width: number): void => {
  try {
    localStorage.setItem(key, String(width))
  } catch {
    return
  }
}

export const getNavWidth = (): number | undefined => getWidth(NAV_WIDTH_KEY)

export const saveNavWidth = (width: number): void => saveWidth(NAV_WIDTH_KEY, width)

export const getThreadWidth = (): number | undefined => getWidth(THREAD_WIDTH_KEY)

export const saveThreadWidth = (width: number): void => saveWidth(THREAD_WIDTH_KEY, width)

export const getChatSound = (): ChatSound => {
  try {
    const value = localStorage.getItem(SOUND_KEY)
    return Object.values(ChatSound).find((s) => s === value) ?? ChatSound.Off
  } catch {
    return ChatSound.Off
  }
}

export const saveChatSound = (sound: ChatSound): void => {
  try {
    localStorage.setItem(SOUND_KEY, sound)
  } catch {
    return
  }
}

let audioContext: AudioContext | null = null

export const playChatSound = (): void => {
  try {
    audioContext ??= new AudioContext()
    const ctx = audioContext
    if (ctx.state === 'suspended') ctx.resume()
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(880, ctx.currentTime)
    gain.gain.setValueAtTime(0.15, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3)
    oscillator.connect(gain)
    gain.connect(ctx.destination)
    oscillator.start()
    oscillator.stop(ctx.currentTime + 0.3)
  } catch {
    return
  }
}

const scrollArea = (element: HTMLElement): HTMLElement | null => {
  let parent = element.parentElement
  while (parent) {
    const { overflowY } = getComputedStyle(parent)
    if (overflowY === 'auto' || overflowY === 'scroll') return parent
    parent = parent.parentElement
  }
  return null
}

export const topSpace = (element: HTMLElement): number => {
  const area = scrollArea(element)
  const top = area?.getBoundingClientRect().top ?? 0
  return element.getBoundingClientRect().top - top
}

export const bottomSpace = (element: HTMLElement): number => {
  const area = scrollArea(element)
  const footer = area?.querySelector(':scope > footer')
  const bottom = footer ? footer.getBoundingClientRect().top : (area?.getBoundingClientRect().bottom ?? window.innerHeight)
  return bottom - element.getBoundingClientRect().bottom
}

export const messageElementId = (ulid: string): string => `message_${ulid}`

export const MESSAGE_LINK_MAX = 5
const MESSAGE_LINK_PATTERN = /\/media\/chat\/[^/]+\/(?:message|thread\/[^/]+)\/([^/]+)$/

export const messageLinkUlid = (href: string): string => {
  const url = new URL(href, window.location.origin)
  if (url.origin !== window.location.origin) return ''
  return url.pathname.match(MESSAGE_LINK_PATTERN)?.[1] ?? ''
}

export const messageLinkPath = (href: string): string => {
  const url = new URL(href, window.location.origin)
  const locale = getLocale(url.pathname)
  const pathname = locale ? url.pathname.slice(locale.length + 1) || '/' : url.pathname
  return `${pathname}${url.search}`
}

export const messageLinkHrefs = (html: string): string[] => {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const hrefs = Array.from(doc.querySelectorAll('a'), (a) => a.getAttribute('href') ?? '').filter((href) => messageLinkUlid(href))
  return [...new Set(hrefs)].slice(0, MESSAGE_LINK_MAX)
}

const anchors = (html: string): HTMLAnchorElement[] => Array.from(new DOMParser().parseFromString(html, 'text/html').querySelectorAll('a'))

const anchorHrefs = (html: string): string[] => anchors(html).map((a) => a.getAttribute('href') ?? '')

export const externalLinkItemsOf = (html: string): ExternalLinkItem[] => {
  const items = anchors(html).flatMap((a) => (a.textContent === a.getAttribute('href') ? (parseExternalLink(a.getAttribute('href') ?? '') ?? []) : []))
  return items.filter((item, i) => items.findIndex((x) => x.href === item.href) === i).slice(0, 3)
}

export const mediaLinkItemsOf = (html: string): MediaLinkItem[] => mediaLinkItems(anchorHrefs(html).join(' '))

export const isAttachLink = (href: string, text?: string): boolean => !!messageLinkUlid(href) || mediaLinkItems(href).length > 0 || (text === href && !!parseExternalLink(href))

export const attachedLinkHrefs = (html: string): string[] => [...messageLinkHrefs(html), ...mediaLinkItemsOf(html).map((item) => item.href), ...externalLinkItemsOf(html).map((item) => item.href)]

export const removeMessageLinks = (html: string, hrefs: string[]): string => {
  if (hrefs.length === 0) return html
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll('a').forEach((a) => {
    if (!hrefs.includes(a.getAttribute('href') ?? '')) return
    const p = a.closest('p')
    a.remove()
    if (p && (p.textContent ?? '').trim().length === 0) p.remove()
  })
  return doc.body.innerHTML
}

export const appendMessageLinks = (html: string, hrefs: string[]): string => {
  if (hrefs.length === 0) return html
  const doc = new DOMParser().parseFromString(html, 'text/html')
  hrefs.forEach((href) => {
    const p = doc.createElement('p')
    const a = doc.createElement('a')
    a.setAttribute('href', href)
    a.textContent = href
    p.appendChild(a)
    doc.body.appendChild(p)
  })
  return doc.body.innerHTML
}

export const shortUrl = (href: string): string => {
  const url = new URL(href)
  const [first, ...rest] = url.pathname.split('/').filter((segment) => segment.length > 0)
  const isLong = rest.length > 0 || url.search.length > 0 || url.hash.length > 0
  return `${url.host}${first ? `/${first}` : ''}${isLong ? '…' : ''}`
}

export const textHtml = (text: string): string => {
  const p = document.createElement('p')
  p.textContent = text
  return p.outerHTML
}

const AI_BLOCK_SELECTOR = 'div[data-type="ai-block"]'

export const aiBlockHtml = (text: string, label: string, provider: string, model: string): string => {
  const block = document.createElement('div')
  block.setAttribute('data-type', 'ai-block')
  block.setAttribute('data-label', label)
  block.setAttribute('data-provider', provider)
  block.setAttribute('data-model', model)
  const lines = text.split('\n').filter((line) => line.trim().length > 0)
  lines.forEach((line) => {
    const p = document.createElement('p')
    p.textContent = line
    block.appendChild(p)
  })
  return `${block.outerHTML}<p></p>`
}

export const normalizeAiBlocks = (html: string, label: string): string => {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll(AI_BLOCK_SELECTOR).forEach((block) => {
    block.querySelector('[data-ai-head]')?.remove()
    const content = block.querySelector('[data-ai-content]')
    const children = Array.from((content ?? block).childNodes)
    const head = doc.createElement('div')
    head.setAttribute('data-ai-head', '')
    ;['label', 'model', 'provider'].forEach((name) => {
      const span = doc.createElement('span')
      span.setAttribute(`data-ai-${name}`, '')
      span.textContent = name === 'label' ? label : (block.getAttribute(`data-${name}`) ?? '')
      head.appendChild(span)
    })
    const body = doc.createElement('div')
    body.setAttribute('data-ai-content', '')
    body.append(...children)
    block.setAttribute('data-label', label)
    block.replaceChildren(head, body)
  })
  return doc.body.innerHTML
}

export const hasSelfMention = (html: string, ulid: string): boolean => {
  if (!ulid || !html.includes('data-type="mention"')) return false
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return !!doc.querySelector(`span[data-type="mention"][data-id="${ulid}"]`)
}

export const markSelfMentions = (html: string, ulid: string): string => {
  if (!ulid || !html.includes('data-type="mention"')) return html
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll(`span[data-type="mention"][data-id="${ulid}"]`).forEach((span) => span.setAttribute('data-self', ''))
  return doc.body.innerHTML
}

export const messageText = (html: string): string => new DOMParser().parseFromString(html, 'text/html').body.textContent ?? ''

export const isEmptyHtml = (html: string): boolean => html.replace(/<[^>]*>/g, '').trim().length === 0

export const messageFirstLine = (html: string): string => {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll('br').forEach((br) => br.replaceWith('\n'))
  const lines = Array.from(doc.body.children, (el) => el.textContent ?? '').flatMap((text) => text.split('\n'))
  return lines.find((line) => line.trim().length > 0)?.trim() ?? ''
}
