import { DOMSerializer } from '@tiptap/pm/model'
import { Editor } from '@tiptap/react'
import { TocArticle, TocHeading } from 'types/internal/media/common'
import { BlogOut, BlogUpdateIn } from 'api/schema/media'
import { ProductStatus, SaleStatus } from 'utils/constants/enum'

const HEADING = 'h1, h2, h3'

export const buildToc = (richtext: string, paidText: string): TocArticle => {
  const headings: TocHeading[] = []
  const parser = new DOMParser()

  const addHeadingIds = (html: string): string => {
    const doc = parser.parseFromString(html, 'text/html')
    doc.body.querySelectorAll(HEADING).forEach((element) => {
      const text = element.textContent?.trim() ?? ''
      if (text === '') return
      const id = `section-${headings.length + 1}`
      element.id = id
      headings.push({ id, level: Number(element.tagName.slice(1)), text })
    })
    return doc.body.innerHTML
  }

  return { richtext: addHeadingIds(richtext), paidText: addHeadingIds(paidText), headings }
}

const COPY_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16" width="14" height="14" data-icon="copy"><path fill-rule="evenodd" d="M4 2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1zM2 5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-1h1v1a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h1v1z"/></svg>'

const CHECK_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16" width="14" height="14" data-icon="check"><path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0"/></svg>'

export const decorateCodeBlocks = (html: string, copyLabel: string): string => {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.body.querySelectorAll('pre').forEach((pre) => {
    const block = doc.createElement('div')
    block.setAttribute('data-code-block', '')
    const button = doc.createElement('button')
    button.type = 'button'
    button.title = copyLabel
    button.setAttribute('aria-label', copyLabel)
    button.setAttribute('data-code-copy', '')
    button.innerHTML = COPY_ICON + CHECK_ICON
    pre.replaceWith(block)
    block.append(button, pre)
  })
  return doc.body.innerHTML
}

export const addHeadingLinks = (html: string, linkLabel: string): string => {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.body.querySelectorAll('h1[id], h2[id], h3[id]').forEach((heading) => {
    const button = doc.createElement('button')
    button.type = 'button'
    button.title = linkLabel
    button.setAttribute('aria-label', linkLabel)
    button.setAttribute('data-heading-link', '')
    button.innerHTML = '<span data-icon="hash">#</span>' + CHECK_ICON
    heading.append(button)
  })
  return doc.body.innerHTML
}

export const blogUpdateIn = (data: BlogOut): BlogUpdateIn => ({
  categoryUlid: data.category.ulid,
  title: data.title,
  content: data.content,
  richtext: data.richtext,
  paidText: data.paidText,
  price: data.product?.price.amount ?? 0,
  saleStatus: data.product?.status === ProductStatus.Stopped ? SaleStatus.Stopped : SaleStatus.OnSale,
  isPromotion: data.isPromotion,
  isLimited: data.isLimited,
  isPublished: data.isPublished,
  publishedAt: data.publishedAt,
})

export const normalizeRichtext = (html: string): string => (html.trim() === '<p></p>' ? '' : html.trim())

export const findTextRange = (editor: Pick<Editor, 'state'>, text: string): { from: number; to: number } | undefined => {
  let range: { from: number; to: number } | undefined
  editor.state.doc.descendants((node, pos) => {
    if (range) return false
    if (!node.isTextblock) return true
    const positions: number[] = []
    let line = ''
    node.forEach((child, offset) => {
      for (let i = 0; i < (child.isText ? (child.text?.length ?? 0) : 1); i++) {
        positions.push(child.isText ? pos + 1 + offset + i : -1)
        line += child.isText ? (child.text?.[i] ?? '') : '\n'
      }
    })
    const index = line.indexOf(text)
    if (index < 0) return false
    const covered = positions.slice(index, index + text.length)
    const from = covered[0]
    const last = covered[covered.length - 1]
    if (from === undefined || last === undefined || covered.some((p) => p < 0)) return false
    range = { from, to: last + 1 }
    return false
  })
  return range
}

export const markChangedBlocks = (html: string, base: string): string => {
  const parser = new DOMParser()
  const baseBlocks = new Set(Array.from(parser.parseFromString(base, 'text/html').body.children, (e) => e.outerHTML))
  const doc = parser.parseFromString(html, 'text/html')
  Array.from(doc.body.children)
    .filter((e) => !baseBlocks.has(e.outerHTML))
    .forEach((e) => e.setAttribute('data-changed', ''))
  return doc.body.innerHTML
}

export const selectionHtml = (editor: Editor): string => {
  if (editor.state.selection.empty) return ''
  const container = document.createElement('div')
  container.appendChild(DOMSerializer.fromSchema(editor.schema).serializeFragment(editor.state.selection.content().content))
  return container.innerHTML
}

export const colorHex = (color: string): string => {
  if (color.startsWith('#')) return color
  const [r = 0, g = 0, b = 0] = (color.match(/\d+/g) ?? []).map(Number)
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`
}
