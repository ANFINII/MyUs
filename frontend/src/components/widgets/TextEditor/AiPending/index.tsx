import { useTranslation } from 'react-i18next'
import { Editor, useEditorState } from '@tiptap/react'
import { AiBlogWriteMode, AiProvider } from 'utils/constants/enum'
import { useAi } from 'components/hooks/useAi'
import Button from 'components/parts/Button'
import IconAi from 'components/parts/Icon/Ai'
import style from './AiPending.module.scss'
import { aiWriteHtml, applyAiWrite, confirmAiWrite, getAiWrite, revertAiWrite } from '../AiWrite'

interface Props {
  editor: Editor
  context: string
  provider?: AiProvider
}

export default function AiPending(props: Props): React.JSX.Element {
  const { editor, context, provider } = props

  const { t } = useTranslation()
  const { isAsking, handleAiBlogWrite } = useAi({ provider })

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
    if (out) applyAiWrite(editor, range, reverted.instruction, out)
  }

  if (!pending) {
    if (!isAsking) return <></>
    return <div className={style.pending}>{t('message.ai.asking')}</div>
  }

  return (
    <div className={style.pending}>
      <span className={style.label}>
        <IconAi size="14" />
        {t(pending.mode === AiBlogWriteMode.Append ? 'textEditor.ai.writeAppended' : 'textEditor.ai.writeReplaced')}
      </span>
      <Button name={t('textEditor.ai.writeConfirm')} color="purple" size="s" onClick={() => confirmAiWrite(editor)} />
      <Button name={t('textEditor.ai.writeRetry')} size="s" loading={isAsking} onClick={handleRetry} />
      <Button name={t('textEditor.ai.writeRevert')} size="s" onClick={() => revertAiWrite(editor)} />
    </div>
  )
}
