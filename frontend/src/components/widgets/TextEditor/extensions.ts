import { Color } from '@tiptap/extension-color'
import Highlight from '@tiptap/extension-highlight'
import Image from '@tiptap/extension-image'
import Subscript from '@tiptap/extension-subscript'
import Superscript from '@tiptap/extension-superscript'
import TextAlign from '@tiptap/extension-text-align'
import { TextStyle } from '@tiptap/extension-text-style'
import Underline from '@tiptap/extension-underline'
import { EditorView } from '@tiptap/pm/view'
import { Extension } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import LinkCardNode from 'components/widgets/Link/Node'
import { AiHighlight } from './AiHighlight'

const RoundedImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      rounded: {
        default: '',
        parseHTML: (element: HTMLElement) => element.getAttribute('data-rounded') ?? '',
        renderHTML: (attributes: { rounded: string }) => (attributes.rounded ? { 'data-rounded': attributes.rounded } : {}),
      },
    }
  },
})

const StyledUnderline = Underline.extend({
  addAttributes() {
    return {
      lineStyle: {
        default: '',
        parseHTML: (element: HTMLElement) => element.style.textDecorationStyle,
        renderHTML: (attributes: { lineStyle: string }) => (attributes.lineStyle ? { style: `text-decoration-style: ${attributes.lineStyle}` } : {}),
      },
      lineColor: {
        default: '',
        parseHTML: (element: HTMLElement) => element.style.textDecorationColor,
        renderHTML: (attributes: { lineColor: string }) => (attributes.lineColor ? { style: `text-decoration-color: ${attributes.lineColor}` } : {}),
      },
    }
  },
})

const BlockLine = Extension.create({
  name: 'blockLine',
  addGlobalAttributes() {
    return [
      {
        types: ['heading', 'paragraph', 'horizontalRule'],
        attributes: {
          linePlace: {
            default: '',
            keepOnSplit: false,
            parseHTML: (element: HTMLElement) => element.getAttribute('data-line-place') ?? '',
            renderHTML: (attributes) => (attributes.linePlace ? { 'data-line-place': attributes.linePlace } : {}),
          },
          lineStyle: {
            default: '',
            keepOnSplit: false,
            parseHTML: (element: HTMLElement) => element.getAttribute('data-line-style') ?? '',
            renderHTML: (attributes) => (attributes.lineStyle ? { 'data-line-style': attributes.lineStyle } : {}),
          },
          lineColor: {
            default: '',
            keepOnSplit: false,
            parseHTML: (element: HTMLElement) => element.style.getPropertyValue('--line-color'),
            renderHTML: (attributes) => (attributes.lineColor ? { style: `--line-color: ${attributes.lineColor}` } : {}),
          },
        },
      },
    ]
  },
})

export const extensions = [
  StarterKit.configure({ heading: { levels: [1, 2, 3, 4, 5] }, link: { openOnClick: false }, underline: false }),
  StyledUnderline,
  BlockLine,
  TextStyle,
  Color,
  Highlight.configure({ multicolor: true }),
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  RoundedImage.configure({ allowBase64: true, resize: { enabled: true, minWidth: 50, alwaysPreserveAspectRatio: true } }),
  Subscript,
  Superscript,
  LinkCardNode,
  AiHighlight,
]

export const handlePaste = (view: EditorView, event: ClipboardEvent): boolean => {
  const href = event.clipboardData?.getData('text/plain').trim() ?? ''
  const linkCard = view.state.schema.nodes.linkCard
  if (!linkCard || !/^https?:\/\/\S+$/.test(href)) return false
  view.dispatch(view.state.tr.replaceSelectionWith(linkCard.create({ href })))
  return true
}
