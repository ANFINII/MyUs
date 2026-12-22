import { useEffect, useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import cx from 'utils/functions/cx'
import { useAi } from 'components/hooks/useAi'
import { useUser } from 'components/hooks/useUser'
import VStack from 'components/parts/Stack/Vertical'
import AiPanel from './AiPanel'
import AiSelect from './AiSelect'
import Toolbar from './Toolbar'
import { extensions, handlePaste } from './extensions'
import style from './TextEditor.module.scss'

interface Props {
  label?: string
  value?: string
  error?: string
  className?: string
  required?: boolean
  isAi?: boolean
  isAiPage?: boolean
  onAiPage?: () => void
  onChange?: (html: string) => void
}

export default function TextEditor(props: Props): React.JSX.Element {
  const { label, value, error, className, required = false, isAi = false, isAiPage = false, onAiPage, onChange } = props

  const { user } = useUser()
  const { aiProvider, aiProviders, handleAiProvider } = useAi()
  const [isAiOpen, setIsAiOpen] = useState<boolean>(false)
  const onChangeRef = useRef(onChange)
  const suppressRef = useRef(false)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  const handleUpdate = ({ editor: e }: { editor: { getHTML: () => string } }) => {
    if (suppressRef.current) return
    onChangeRef.current?.(e.getHTML())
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

  const handleAi = () => (onAiPage ? onAiPage() : setIsAiOpen(!isAiOpen))
  const handleLabel = () => editor?.commands.focus()
  const isAiPanel = isAi && !onAiPage && (isAiPage || isAiOpen)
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
          <div className={cx(style.editor, isError && style.error, isAiPage && style.tall)}>
            <Toolbar editor={editor} isAi={isAi && !isAiPage} isAiOpen={isAiOpen} isAiDisabled={!user.isAiConnected} onAi={handleAi} />
            <EditorContent editor={editor} />
          </div>
          {isAiPanel && <AiPanel editor={editor} provider={aiProvider} providers={aiProviders} onProvider={handleAiProvider} />}
          {isAiPanel && user.isAiConnected && <AiSelect editor={editor} provider={aiProvider} />}
        </div>
      )}
      {error && <p className={style.error_text}>{error}</p>}
    </VStack>
  )
}
