import { useTranslation } from 'react-i18next'
import { Editor, useEditorState } from '@tiptap/react'
import Badge from 'components/parts/Badge'
import IconAi from 'components/parts/Icon/Ai'
import style from './AiSelect.module.scss'

interface Props {
  editor: Editor
  onWrite: () => void
}

export default function AiSelect(props: Props): React.JSX.Element {
  const { editor, onWrite } = props

  const { t } = useTranslation()

  const selected = useEditorState({
    editor,
    selector: ({ editor: e }): { top: number; left: number; isFocused: boolean } | undefined => {
      const row = e.view.dom.closest<HTMLElement>('[data-editor-row]')
      if (e.state.selection.empty || !row) return undefined
      const coords = e.view.coordsAtPos(e.state.selection.from)
      const rect = row.getBoundingClientRect()
      return { top: coords.bottom - rect.top + 6, left: Math.max(0, coords.left - rect.left), isFocused: e.isFocused }
    },
  })

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => e.preventDefault()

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
      <Badge label={t('textEditor.ai.fix')} color="purple" weight="bold" icon={<IconAi size="14" />} onClick={onWrite} />
    </div>
  )
}
