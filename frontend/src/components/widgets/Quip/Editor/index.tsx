import { useCallback } from 'react'
import Placeholder from '@tiptap/extension-placeholder'
import { EditorView } from '@tiptap/pm/view'
import { Editor, EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import cx from 'utils/functions/cx'
import { MEDIA_LINK_MAX } from 'utils/functions/media/common'
import { linkKind } from 'utils/functions/media/link'
import LinkCardNode from 'components/widgets/Link/Node'
import style from './QuipEditor.module.scss'

const URL_PATTERN = /https?:\/\/\S+/g

const InlineLinkCardNode = LinkCardNode.extend({ group: 'inline', inline: true })

const isCardHref = (href: string): boolean => {
  const kind = linkKind(href)
  return kind === 'media' || kind === 'message' || kind === 'external'
}

const textToContent = (text: string) => ({
  type: 'doc',
  content: text.split('\n').map((line) => {
    const parts: { type: string; text?: string; attrs?: { href: string } }[] = []
    let last = 0
    for (const m of line.matchAll(URL_PATTERN)) {
      if (!isCardHref(m[0]) || parts.filter((p) => p.type === 'linkCard').length >= MEDIA_LINK_MAX) continue
      if (m.index > last) parts.push({ type: 'text', text: line.slice(last, m.index) })
      parts.push({ type: 'linkCard', attrs: { href: m[0] } })
      last = m.index + m[0].length
    }
    if (last < line.length) parts.push({ type: 'text', text: line.slice(last) })
    return { type: 'paragraph', content: parts }
  }),
})

const editorText = (editor: Editor): string => editor.state.doc.textBetween(0, editor.state.doc.content.size, '\n', (node) => (node.type.name === 'linkCard' ? String(node.attrs.href) : ''))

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
  InlineLinkCardNode,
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
      const linkCard = state.schema.nodes.linkCard
      if (!linkCard) return
      const tr = state.tr
      let count = 0
      state.doc.descendants((node) => {
        if (node.type.name === 'linkCard') count += 1
      })
      state.doc.descendants((node, pos) => {
        if (!node.isText || !node.text) return
        for (const m of node.text.matchAll(URL_PATTERN)) {
          if (!isCardHref(m[0]) || count >= MEDIA_LINK_MAX) continue
          if (linkKind(m[0]) === 'external' && !/\s/.test(node.text[m.index + m[0].length] ?? '')) continue
          const from = tr.mapping.map(pos + m.index)
          tr.replaceWith(from, from + m[0].length, linkCard.create({ href: m[0] }))
          count += 1
        }
      })
      if (tr.docChanged) editor.view.dispatch(tr)
      onChange(editorText(editor))
    },
    [onChange],
  )

  const handlePaste = useCallback((view: EditorView, event: ClipboardEvent) => {
    const text = event.clipboardData?.getData('text/plain').trim() ?? ''
    const linkCard = view.state.schema.nodes.linkCard
    if (!isCardHref(text) || !linkCard) return false
    let count = 0
    view.state.doc.descendants((node) => {
      if (node.type.name === 'linkCard') count += 1
    })
    if (count >= MEDIA_LINK_MAX) return false
    view.dispatch(view.state.tr.replaceSelectionWith(linkCard.create({ href: text })))
    return true
  }, [])

  const editor = useEditor({
    extensions: [...baseExtensions, Placeholder.configure({ placeholder, showOnlyWhenEditable: false })],
    content: textToContent(value),
    immediatelyRender: false,
    editorProps: { handlePaste },
    onUpdate: handleUpdate,
  })

  return (
    <div className={cx(style.box, className)}>
      {label && <span>{label}</span>}
      <div className={style.editor}>{editor && <EditorContent editor={editor} />}</div>
    </div>
  )
}
