import { useCallback } from 'react'
import Placeholder from '@tiptap/extension-placeholder'
import { Editor, EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import cx from 'utils/functions/cx'
import { MEDIA_LINK_MAX, MediaLinkItem, mediaLinkItems } from 'utils/functions/media/common'
import MediaLinkNode from './MediaLinkNode'
import style from './QuipEditor.module.scss'

const ULID_LENGTH = 26
const URL_PATTERN = /https?:\/\/\S+/g

const toLinkItem = (href: string): MediaLinkItem | undefined => {
  const item = mediaLinkItems(href)[0]
  return item && item.href === href && item.ulid.length === ULID_LENGTH ? item : undefined
}

const textToContent = (text: string) => ({
  type: 'doc',
  content: text.split('\n').map((line) => {
    const parts: { type: string; text?: string; attrs?: MediaLinkItem }[] = []
    let last = 0
    for (const m of line.matchAll(URL_PATTERN)) {
      const item = toLinkItem(m[0])
      if (!item || parts.filter((p) => p.type === 'mediaLink').length >= MEDIA_LINK_MAX) continue
      if (m.index > last) parts.push({ type: 'text', text: line.slice(last, m.index) })
      parts.push({ type: 'mediaLink', attrs: item })
      last = m.index + m[0].length
    }
    if (last < line.length) parts.push({ type: 'text', text: line.slice(last) })
    return { type: 'paragraph', content: parts }
  }),
})

const editorText = (editor: Editor): string => editor.state.doc.textBetween(0, editor.state.doc.content.size, '\n', (node) => (node.type.name === 'mediaLink' ? String(node.attrs.href) : ''))

const baseExtensions = [
  StarterKit.configure({
    blockquote: false,
    bold: false,
    bulletList: false,
    code: false,
    codeBlock: false,
    hardBreak: false,
    heading: false,
    horizontalRule: false,
    italic: false,
    link: false,
    listItem: false,
    listKeymap: false,
    orderedList: false,
    strike: false,
    underline: false,
  }),
  MediaLinkNode,
]

interface Props {
  label?: string
  value: string
  placeholder?: string
  className?: string
  onChange: (text: string) => void
}

export default function QuipEditor(props: Props): React.JSX.Element {
  const { label, value, placeholder, className, onChange } = props

  const handleUpdate = useCallback(
    ({ editor }: { editor: Editor }) => {
      const { state } = editor
      const mediaLink = state.schema.nodes.mediaLink
      if (!mediaLink) return
      const tr = state.tr
      let count = 0
      state.doc.descendants((node) => {
        if (node.type.name === 'mediaLink') count += 1
      })
      state.doc.descendants((node, pos) => {
        if (!node.isText || !node.text) return
        for (const m of node.text.matchAll(URL_PATTERN)) {
          const item = toLinkItem(m[0])
          if (!item || count >= MEDIA_LINK_MAX) continue
          const from = tr.mapping.map(pos + m.index)
          tr.replaceWith(from, from + m[0].length, mediaLink.create(item))
          count += 1
        }
      })
      if (tr.docChanged) editor.view.dispatch(tr)
      onChange(editorText(editor))
    },
    [onChange],
  )

  const editor = useEditor({
    extensions: [...baseExtensions, Placeholder.configure({ placeholder, showOnlyWhenEditable: false })],
    content: textToContent(value),
    immediatelyRender: false,
    onUpdate: handleUpdate,
  })

  return (
    <div className={cx(style.box, className)}>
      {label && <span className={style.label}>{label}</span>}
      <div className={style.editor}>{editor && <EditorContent editor={editor} />}</div>
    </div>
  )
}
