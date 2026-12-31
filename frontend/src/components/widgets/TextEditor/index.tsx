import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Color } from '@tiptap/extension-color'
import Highlight from '@tiptap/extension-highlight'
import Image from '@tiptap/extension-image'
import Subscript from '@tiptap/extension-subscript'
import Superscript from '@tiptap/extension-superscript'
import TextAlign from '@tiptap/extension-text-align'
import { TextStyle } from '@tiptap/extension-text-style'
import Underline from '@tiptap/extension-underline'
import { EditorView } from '@tiptap/pm/view'
import { EditorContent, Extension, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { AiProvider } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { EMBEDDED_IMAGE } from 'utils/functions/sanitize'
import { useAi } from 'components/hooks/useAi'
import { useUser } from 'components/hooks/useUser'
import VStack from 'components/parts/Stack/Vertical'
import LinkCardNode from 'components/widgets/Link/Node'
import { AiHighlight } from './AiHighlight'
import AiPanel, { TabType } from './AiPanel'
import AiPending from './AiPending'
import AiSelect from './AiSelect'
import { AiWrite } from './AiWrite'
import Toolbar from './Toolbar'
import style from './TextEditor.module.scss'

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
  parseHTML: () => [{ tag: EMBEDDED_IMAGE }],
  addInputRules: () => [],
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

const extensions = [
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
  AiWrite,
]

interface Props {
  label?: string
  value?: string
  context?: string
  error?: string
  className?: string
  required?: boolean
  isAi?: boolean
  provider?: AiProvider
  onProvider?: (provider: AiProvider) => void
  onChange?: (html: string) => void
}

export default function TextEditor(props: Props): React.JSX.Element {
  const { label, value, context = '', error, className, required = false, isAi = false, provider, onProvider, onChange } = props

  const { user } = useUser()
  const { aiProvider, aiProviders, handleAiProvider } = useAi({ provider })
  const [isAiOpen, setIsAiOpen] = useState<boolean>(false)
  const [aiTab, setAiTab] = useState<TabType>('write')
  const onChangeRef = useRef(onChange)
  const suppressRef = useRef(false)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  const handleUpdate = ({ editor: e }: { editor: { getHTML: () => string } }) => {
    if (suppressRef.current) return
    onChangeRef.current?.(e.getHTML())
  }

  const handlePaste = (view: EditorView, event: ClipboardEvent) => {
    const href = event.clipboardData?.getData('text/plain').trim() ?? ''
    const linkCard = view.state.schema.nodes.linkCard
    if (!linkCard || !/^https?:\/\/\S+$/.test(href)) return false
    view.dispatch(view.state.tr.replaceSelectionWith(linkCard.create({ href })))
    return true
  }

  const editor = useEditor({
    extensions,
    content: value ?? '',
    immediatelyRender: false,
    editorProps: { handlePaste },
    onUpdate: handleUpdate,
  })

  useEffect(() => {
    if (!editor) return
    const current = editor.getHTML()
    const next = value ?? ''
    if (current === next) return

    suppressRef.current = true
    editor.commands.setContent(next, { emitUpdate: false })
    suppressRef.current = false
  }, [editor, value])

  const handleAi = () => setIsAiOpen(!isAiOpen)

  const handleAiWrite = () => {
    flushSync(() => {
      setIsAiOpen(true)
      setAiTab('write')
    })
    editor?.view.dom.closest('[data-editor-row]')?.querySelector<HTMLTextAreaElement>('[data-ai-write] textarea')?.focus()
  }

  const handleLabel = () => editor?.commands.focus()
  const isError = !!error || (error === '' && required && !value)

  return (
    <VStack gap="2" className={className}>
      {label && (
        <label className={style.label} onClick={handleLabel}>
          {label}
          {required && <span className={style.required}>*</span>}
        </label>
      )}
      {editor && (
        <div className={style.row} data-editor-row="">
          <div className={cx(style.editor, isError && style.error)}>
            <Toolbar editor={editor} isAi={isAi} isAiOpen={isAiOpen} isAiDisabled={!user.isAiConnected} onAi={handleAi} />
            <EditorContent editor={editor} />
            {isAi && <AiPending editor={editor} context={context} provider={aiProvider} />}
          </div>
          {isAi && isAiOpen && <AiPanel editor={editor} context={context} provider={aiProvider} providers={aiProviders} tab={aiTab} onProvider={onProvider ?? handleAiProvider} onTab={setAiTab} />}
          {isAi && user.isAiConnected && <AiSelect editor={editor} onWrite={handleAiWrite} />}
        </div>
      )}
      {error && <p className={style.error_text}>{error}</p>}
    </VStack>
  )
}
