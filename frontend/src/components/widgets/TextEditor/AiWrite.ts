import { Node, Slice } from '@tiptap/pm/model'
import { Plugin, PluginKey, EditorState } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { Editor, Extension, getHTMLFromFragment } from '@tiptap/react'
import { BlogAiWriteOut } from 'api/schema/media'
import { AiBlogWriteMode } from 'utils/constants/enum'
import { selectionHtml } from 'utils/functions/media/blog'

export interface AiWriteRange {
  from: number
  to: number
  isSelection: boolean
}

export interface AiWritePending {
  from: number
  to: number
  start: number
  range: AiWriteRange
  original: Slice
  instruction: string
  mode: AiBlogWriteMode
}

const key = new PluginKey<AiWritePending | null>('aiWrite')

export const AiWrite = Extension.create({
  name: 'aiWrite',
  addProseMirrorPlugins() {
    return [
      new Plugin<AiWritePending | null>({
        key,
        state: {
          init: () => null,
          apply: (tr, pending) => {
            const next = tr.getMeta(key)
            if (next !== undefined) return next
            if (!pending || !tr.docChanged) return pending
            const from = tr.mapping.map(pending.from, 1)
            const to = tr.mapping.map(pending.to, -1)
            return from < to ? { ...pending, from, to } : null
          },
        },
        props: {
          decorations: (state) => {
            const pending = key.getState(state)
            if (!pending) return DecorationSet.empty

            const decorations: Decoration[] = []
            state.doc.forEach((node, offset) => {
              const end = offset + node.nodeSize
              if (end <= pending.from || offset >= pending.to) return
              if (offset >= pending.from && end <= pending.to) {
                decorations.push(Decoration.node(offset, end, { 'data-ai-write': 'block' }))
                return
              }
              decorations.push(Decoration.inline(Math.max(offset, pending.from), Math.min(end, pending.to), { 'data-ai-write': 'inline' }))
            })

            return DecorationSet.create(state.doc, decorations)
          },
        },
      }),
    ]
  },
})

export const getAiWrite = (state: EditorState): AiWritePending | null => key.getState(state) ?? null

export const aiWriteRange = (editor: Editor): AiWriteRange => {
  const { empty, from, to } = editor.state.selection
  if (!empty) return { from, to, isSelection: true }
  return { from: 0, to: editor.state.doc.content.size, isSelection: false }
}

export const aiWriteHtml = (editor: Editor, range: AiWriteRange): string => {
  if (range.isSelection) return selectionHtml(editor)
  return editor.isEmpty ? '' : editor.getHTML()
}

const inlineHtml = (doc: Node, at: { from: number; to: number }, html: string): string => {
  if (at.from === at.to || !doc.resolve(at.from).sameParent(doc.resolve(at.to))) return html
  const single = /^<p[^>]*>((?:(?!<\/p>).)*)<\/p>$/s.exec(html.trim())
  return single ? (single[1] ?? '') : html
}

export const confirmAiWrite = (editor: Editor): void => {
  editor.view.dispatch(editor.state.tr.setMeta(key, null))
}

export const revertAiWrite = (editor: Editor): AiWritePending | null => {
  const pending = getAiWrite(editor.state)
  if (!pending) return null
  editor.view.dispatch(editor.state.tr.replace(pending.from, pending.to, pending.original).setMeta(key, null))
  return pending
}

export const applyAiWrite = (editor: Editor, range: AiWriteRange, instruction: string, out: BlogAiWriteOut): boolean => {
  const oldDoc = editor.state.doc
  const isAppend = out.mode === AiBlogWriteMode.Append && !editor.isEmpty
  const at = isAppend ? { from: range.to, to: range.to } : { from: range.from, to: range.to }
  const content = range.isSelection ? inlineHtml(oldDoc, at, out.html) : out.html

  editor.chain().focus().insertContentAt(at, content).run()

  const newDoc = editor.state.doc
  const start = oldDoc.content.findDiffStart(newDoc.content)
  const end = oldDoc.content.findDiffEnd(newDoc.content)
  if (start === null || !end) return false

  const overlap = Math.max(0, start - Math.min(end.a, end.b))
  const pending: AiWritePending = { from: start, to: end.b + overlap, start, range, original: oldDoc.slice(start, end.a + overlap), instruction, mode: out.mode }
  editor.view.dispatch(editor.state.tr.setMeta(key, pending))
  return true
}

export const followAiWrite = (editor: Editor, pending: AiWritePending, out: BlogAiWriteOut): boolean => {
  const oldDoc = editor.state.doc
  const isAppend = out.mode === AiBlogWriteMode.Append
  const at = isAppend ? { from: pending.to, to: pending.to } : { from: pending.from, to: pending.to }

  editor.chain().focus().insertContentAt(at, inlineHtml(oldDoc, at, out.html)).run()

  const newDoc = editor.state.doc
  const start = oldDoc.content.findDiffStart(newDoc.content)
  if (start === null) return false

  const from = Math.min(pending.from, start)
  const to = pending.to + newDoc.content.size - oldDoc.content.size
  editor.view.dispatch(editor.state.tr.setMeta(key, { ...pending, from, to }))
  return true
}

export const aiWriteBefore = (editor: Editor, pending: AiWritePending): string => {
  const { doc } = editor.state.tr.replace(pending.from, pending.to, pending.original)
  return getHTMLFromFragment(doc.content, editor.schema)
}
