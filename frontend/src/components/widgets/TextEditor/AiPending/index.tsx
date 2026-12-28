import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Editor, useEditorState } from '@tiptap/react'
import { AiBlogWriteMode, AiProvider } from 'utils/constants/enum'
import { selectionHtml } from 'utils/functions/media/blog'
import { useAi } from 'components/hooks/useAi'
import { useToast } from 'components/hooks/useToast'
import Button from 'components/parts/Button'
import IconAi from 'components/parts/Icon/Ai'
import style from './AiPending.module.scss'
import Compare from '../AiPanel/Compare'
import Note from '../AiPanel/Note'
import { aiWriteBefore, aiWriteHtml, applyAiWrite, confirmAiWrite, followAiWrite, getAiWrite, revertAiWrite } from '../AiWrite'

const CHIPS = ['short', 'detail', 'polite'] as const

interface Props {
  editor: Editor
  context: string
  provider?: AiProvider
}

export default function AiPending(props: Props): React.JSX.Element {
  const { editor, context, provider } = props

  const { t } = useTranslation()
  const { isAsking, handleAiBlogWrite } = useAi({ provider })
  const { handleToast } = useToast()

  const [instruction, setInstruction] = useState<string>('')
  const [before, setBefore] = useState<string>('')

  const pending = useEditorState({ editor, selector: ({ editor: e }) => getAiWrite(e.state) })

  const handleRetry = async () => {
    const reverted = revertAiWrite(editor)
    if (!reverted) return
    const shift = reverted.from - reverted.start
    const range = { ...reverted.range, from: reverted.range.isSelection ? reverted.range.from + shift : 0, to: reverted.range.isSelection ? reverted.range.to + shift : editor.state.doc.content.size }
    if (range.isSelection) editor.commands.setTextSelection(range)
    const html = aiWriteHtml(editor, range)
    editor.setEditable(false, false)
    const out = await handleAiBlogWrite(html, context, reverted.instruction)
    editor.setEditable(true, false)
    if (!out) return
    if (!applyAiWrite(editor, range, reverted.instruction, out)) handleToast(t('textEditor.ai.empty'), false)
  }

  const handleConfirm = () => {
    confirmAiWrite(editor)
    setBefore('')
  }

  const handleRevert = () => {
    revertAiWrite(editor)
    setBefore('')
  }

  const handleFollow = async (text: string) => {
    if (!pending || text.trim() === '' || isAsking) return
    editor.commands.setTextSelection({ from: pending.from, to: pending.to })
    const html = selectionHtml(editor)
    editor.setEditable(false, false)
    const out = await handleAiBlogWrite(html, context, text.trim())
    editor.setEditable(true, false)
    if (!out) return
    if (!followAiWrite(editor, pending, out)) return handleToast(t('textEditor.ai.empty'), false)
    setInstruction('')
  }

  if (!pending) {
    if (!isAsking) return <></>
    return <div className={style.pending}>{t('message.ai.asking')}</div>
  }

  const isAppend = pending.mode === AiBlogWriteMode.Append

  const actions = [
    { name: t('textEditor.ai.writeConfirm'), color: 'purple' as const, onClick: handleConfirm },
    { name: t('textEditor.ai.writeRevert'), color: 'white' as const, onClick: handleRevert },
    { name: t('action.close'), color: 'white' as const, onClick: () => setBefore('') },
  ]

  return (
    <>
      <div className={style.pending}>
        <span className={style.label}>
          <IconAi size="14" />
          {t(isAppend ? 'textEditor.ai.writeAppended' : 'textEditor.ai.writeReplaced')}
        </span>
        {pending.original.size > 0 && <Button name={t('textEditor.ai.writeCompare')} size="s" onClick={() => setBefore(aiWriteBefore(editor, pending))} />}
        <Button name={t('textEditor.ai.writeConfirm')} color="purple" size="s" onClick={handleConfirm} />
        <Button name={t('textEditor.ai.writeRetry')} size="s" loading={isAsking} onClick={handleRetry} />
        <Button name={t('textEditor.ai.writeRevert')} size="s" onClick={handleRevert} />
      </div>
      <div className={style.follow}>
        <div className={style.chips}>
          <span className={style.scope}>{t(isAppend ? 'textEditor.ai.followAppended' : 'textEditor.ai.followReplaced')}</span>
          {CHIPS.map((chip) => (
            <button key={chip} type="button" className={style.chip} disabled={isAsking} onClick={() => handleFollow(t(`textEditor.ai.fixInstruction.${chip}`))}>
              {t(`textEditor.ai.fixChip.${chip}`)}
            </button>
          ))}
        </div>
        <Note value={instruction} onChange={setInstruction} />
        <Button name={t('textEditor.ai.fixSend')} color="purple" size="s" className={style.send} disabled={instruction.trim() === ''} loading={isAsking} onClick={() => handleFollow(instruction)} />
      </div>
      <Compare
        open={before !== ''}
        title={t('textEditor.ai.writeCompare')}
        before={before}
        beforeCaption={t('textEditor.ai.writeBefore')}
        after={before === '' ? '' : editor.getHTML()}
        afterCaption={t('textEditor.ai.writeAfter')}
        emptyText=""
        isMark
        actions={actions}
        onClose={() => setBefore('')}
      />
    </>
  )
}
