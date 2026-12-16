import { ChangeEvent, KeyboardEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Editor, useEditorState } from '@tiptap/react'
import { AiProvider } from 'utils/constants/enum'
import { selectionHtml } from 'utils/functions/media/blog'
import { sanitizeHtml } from 'utils/functions/sanitize'
import { useAi } from 'components/hooks/useAi'
import Badge from 'components/parts/Badge'
import IconAi from 'components/parts/Icon/Ai'
import style from './AiSelect.module.scss'

const CHIPS = ['easy', 'short', 'detail', 'polite', 'casual', 'typo'] as const
const INSTRUCTION_LIMIT = 500

interface Anchor {
  top: number
  left: number
}

interface Range {
  from: number
  to: number
}

interface Props {
  editor: Editor
  provider?: AiProvider
}

export default function AiSelect(props: Props): React.JSX.Element {
  const { editor, provider } = props

  const { t } = useTranslation()
  const { isAsking, aiBlogFix, handleAiBlogFix, handleAiBlogFixClear } = useAi({ provider })
  const [isOpen, setIsOpen] = useState<boolean>(false)
  const [instruction, setInstruction] = useState<string>('')
  const [html, setHtml] = useState<string>('')
  const [range, setRange] = useState<Range>({ from: 0, to: 0 })
  const [anchor, setAnchor] = useState<Anchor>({ top: 0, left: 0 })
  const selected = useEditorState({
    editor,
    selector: ({ editor: e }): (Anchor & { isFocused: boolean }) | undefined => {
      const row = e.view.dom.closest<HTMLElement>('[data-editor-row]')
      if (e.state.selection.empty || !row) return undefined
      const coords = e.view.coordsAtPos(e.state.selection.from)
      const rect = row.getBoundingClientRect()
      return { top: coords.bottom - rect.top + 6, left: Math.max(0, coords.left - rect.left), isFocused: e.isFocused }
    },
  })

  const isSending = instruction.trim() === '' || isAsking

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!(e.target instanceof HTMLTextAreaElement)) e.preventDefault()
  }

  const handleInstruction = (e: ChangeEvent<HTMLTextAreaElement>) => setInstruction(e.target.value)

  const handleOpen = () => {
    if (!selected) return
    const { from, to } = editor.state.selection
    setRange({ from, to })
    setHtml(selectionHtml(editor))
    setAnchor({ top: selected.top, left: selected.left })
    handleAiBlogFixClear()
    setIsOpen(true)
  }

  const handleClose = () => {
    setIsOpen(false)
    setInstruction('')
    handleAiBlogFixClear()
  }

  const handleSend = async (text: string) => {
    if (text.trim() === '' || isAsking) return
    await handleAiBlogFix(html, text.trim())
  }

  const handleChip = async (chip: (typeof CHIPS)[number]) => await handleSend(t(`textEditor.ai.fixInstruction.${chip}`))

  const handleKeyDown = async (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing) {
      e.preventDefault()
      await handleSend(instruction)
    }
  }

  const handleApply = () => {
    if (!aiBlogFix) return
    const single = /^<p[^>]*>((?:(?!<\/p>).)*)<\/p>$/s.exec(aiBlogFix.html.trim())
    const isInline = editor.state.doc.resolve(range.from).sameParent(editor.state.doc.resolve(range.to))
    editor
      .chain()
      .focus()
      .insertContentAt(range, isInline && single ? (single[1] ?? '') : aiBlogFix.html)
      .run()
    handleClose()
  }

  if (isOpen) {
    return (
      <div className={style.popover} style={anchor} onMouseDown={handleMouseDown}>
        <div className={style.chips}>
          {CHIPS.map((chip) => (
            <button key={chip} type="button" className={style.chip} disabled={isAsking} onClick={() => handleChip(chip)}>
              {t(`textEditor.ai.fixChip.${chip}`)}
            </button>
          ))}
        </div>
        <div className={style.input}>
          <textarea
            value={instruction}
            maxLength={INSTRUCTION_LIMIT}
            rows={1}
            placeholder={t('textEditor.ai.fixPlaceholder')}
            disabled={isAsking}
            className={style.textarea}
            onChange={handleInstruction}
            onKeyDown={handleKeyDown}
          />
          <button type="button" className={style.solid} disabled={isSending} onClick={() => handleSend(instruction)}>
            {t(isAsking ? 'message.ai.asking' : 'textEditor.ai.fixSend')}
          </button>
        </div>
        {aiBlogFix && (
          <div className={style.result}>
            <span className={style.caption}>{t('textEditor.ai.fixResult')}</span>
            <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(aiBlogFix.html) }} />
          </div>
        )}
        <div className={style.actions}>
          {aiBlogFix && (
            <button type="button" className={style.solid} onClick={handleApply}>
              {t('textEditor.ai.fixApply')}
            </button>
          )}
          <button type="button" className={style.line} onClick={handleClose}>
            {t('action.close')}
          </button>
        </div>
      </div>
    )
  }

  if (!selected?.isFocused) return <></>

  return (
    <div className={style.bubble} style={{ top: selected.top, left: selected.left }} onMouseDown={handleMouseDown}>
      <button type="button" className={style.format} title={t('textEditor.bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
        <b>B</b>
      </button>
      <button type="button" className={style.format} title={t('textEditor.italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
        <i>I</i>
      </button>
      <button type="button" className={style.format} title={t('textEditor.underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}>
        <u>U</u>
      </button>
      <span className={style.divider} />
      <Badge label={t('textEditor.ai.fix')} color="purple" weight="bold" icon={<IconAi size="14" />} onClick={handleOpen} />
    </div>
  )
}
