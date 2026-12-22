import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { Editor, Extension } from '@tiptap/react'
import { findTextRange } from 'utils/functions/media/blog'

export interface AiHighlightMark {
  text: string
  kind: string
  isActive: boolean
}

const key = new PluginKey<AiHighlightMark[]>('aiHighlight')

export const setAiHighlight = (editor: Editor, marks: AiHighlightMark[]): void => {
  if (!key.getState(editor.state)) return
  editor.view.dispatch(editor.state.tr.setMeta(key, marks))
}

export const AiHighlight = Extension.create({
  name: 'aiHighlight',
  addProseMirrorPlugins() {
    return [
      new Plugin<AiHighlightMark[]>({
        key,
        state: {
          init: () => [],
          apply: (tr, marks) => tr.getMeta(key) ?? marks,
        },
        props: {
          decorations: (state) => {
            const marks = key.getState(state) ?? []

            const decorations = marks.flatMap((mark) => {
              const range = findTextRange({ state }, mark.text)
              if (!range) return []
              return [Decoration.inline(range.from, range.to, { 'data-ai-kind': mark.kind.toLowerCase(), 'data-ai-active': mark.isActive ? 'on' : 'off' })]
            })

            return DecorationSet.create(state.doc, decorations)
          },
        },
      }),
    ]
  },
})
