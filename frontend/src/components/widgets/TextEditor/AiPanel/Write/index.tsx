import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Editor, useEditorState } from '@tiptap/react'
import { AiProvider } from 'utils/constants/enum'
import { useAi } from 'components/hooks/useAi'
import { useToast } from 'components/hooks/useToast'
import Button from 'components/parts/Button'
import style from './Write.module.scss'
import Note from '../Note'
import { aiWriteHtml, aiWriteRange, applyAiWrite, confirmAiWrite } from '../../AiWrite'

const CHIPS = ['continue', 'readable', 'summary'] as const
const SELECTION_CHIPS = ['easy', 'short', 'detail', 'polite', 'casual', 'typo'] as const

interface Props {
  editor: Editor
  context: string
  provider?: AiProvider
}

export default function Write(props: Props): React.JSX.Element {
  const { editor, context, provider } = props

  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { isAsking, handleAiBlogWrite } = useAi({ provider })
  const [instruction, setInstruction] = useState<string>('')

  const isSelection = useEditorState({ editor, selector: ({ editor: e }) => !e.state.selection.empty })

  const handleSend = async (text: string) => {
    if (text.trim() === '' || isAsking) return
    confirmAiWrite(editor)
    const range = aiWriteRange(editor)
    const html = aiWriteHtml(editor, range)
    editor.setEditable(false, false)
    const out = await handleAiBlogWrite(html, context, text.trim())
    editor.setEditable(true, false)
    if (!out) return
    if (!applyAiWrite(editor, range, text.trim(), out)) return handleToast(t('textEditor.ai.empty'), false)
    setInstruction('')
  }

  return (
    <div className={style.write} data-ai-write="">
      <div className={style.chips}>
        <span className={style.scope}>{t(isSelection ? 'textEditor.ai.writeSelection' : 'textEditor.ai.writeAll')}</span>
        {isSelection
          ? SELECTION_CHIPS.map((chip) => (
              <button key={chip} type="button" className={style.chip} disabled={isAsking} onClick={() => handleSend(t(`textEditor.ai.fixInstruction.${chip}`))}>
                {t(`textEditor.ai.fixChip.${chip}`)}
              </button>
            ))
          : CHIPS.map((chip) => (
              <button key={chip} type="button" className={style.chip} disabled={isAsking} onClick={() => handleSend(t(`textEditor.ai.writeInstruction.${chip}`))}>
                {t(`textEditor.ai.writeChip.${chip}`)}
              </button>
            ))}
      </div>
      <Note value={instruction} onChange={setInstruction} />
      <Button name={t('textEditor.ai.fixSend')} color="purple" size="s" className={style.send} disabled={instruction.trim() === ''} loading={isAsking} onClick={() => handleSend(instruction)} />
      <p className={style.guide}>{t('textEditor.ai.writeGuide')}</p>
    </div>
  )
}
