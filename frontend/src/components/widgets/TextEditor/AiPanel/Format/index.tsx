import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Editor } from '@tiptap/react'
import { AiBlogFormatKind } from 'utils/constants/enum'
import { sanitizeHtml } from 'utils/functions/sanitize'
import { useAi } from 'components/hooks/useAi'
import Button from 'components/parts/Button'
import CheckBox from 'components/parts/Input/CheckBox'
import ToggleField from 'components/parts/Input/ToggleField'
import Modal from 'components/parts/Modal'
import style from './Format.module.scss'

const KINDS = [AiBlogFormatKind.Heading, AiBlogFormatKind.List, AiBlogFormatKind.Paragraph, AiBlogFormatKind.Emphasis, AiBlogFormatKind.Line]

interface Props {
  editor: Editor
}

export default function Format(props: Props): React.JSX.Element {
  const { editor } = props

  const { t } = useTranslation()
  const { isAsking, aiBlogFormat, handleAiBlogFormat, handleAiBlogFormatClear } = useAi()
  const [isTextKeep, setIsTextKeep] = useState<boolean>(true)
  const [kinds, setKinds] = useState<AiBlogFormatKind[]>([AiBlogFormatKind.Heading, AiBlogFormatKind.List, AiBlogFormatKind.Paragraph, AiBlogFormatKind.Emphasis])
  const [before, setBefore] = useState<string>('')

  const handleKeep = () => setIsTextKeep(!isTextKeep)
  const handleKind = (kind: AiBlogFormatKind) => setKinds(kinds.includes(kind) ? kinds.filter((k) => k !== kind) : [...kinds, kind])

  const handleFormat = async () => {
    const html = editor.getHTML()
    setBefore(html)
    await handleAiBlogFormat(html, kinds, isTextKeep)
  }

  const handleApply = () => {
    if (!aiBlogFormat) return
    editor.chain().focus().setContent(aiBlogFormat.html, { emitUpdate: true }).run()
    handleAiBlogFormatClear()
  }

  const actions = [
    { name: t('textEditor.ai.formatApply'), color: 'blue' as const, onClick: handleApply },
    { name: t('action.cancel'), color: 'white' as const, onClick: handleAiBlogFormatClear },
  ]

  return (
    <div className={style.format}>
      <div className={style.kinds}>
        {KINDS.map((kind) => (
          <CheckBox key={kind} label={t(`textEditor.ai.formatKind.${kind}`)} checked={kinds.includes(kind)} onChange={() => handleKind(kind)} />
        ))}
      </div>
      <ToggleField label={t('textEditor.ai.formatKeep')} isActive={isTextKeep} onClick={handleKeep} />
      <Button name={t('textEditor.ai.format')} color="purple" size="s" loading={isAsking} disabled={kinds.length === 0} onClick={handleFormat} />
      <p className={style.note}>{t('textEditor.ai.note')}</p>
      <Modal open={!!aiBlogFormat} title={t('textEditor.ai.formatTitle')} size="l" actions={actions} onClose={handleAiBlogFormatClear}>
        {aiBlogFormat && (
          <div className={style.modal}>
            <div className={style.columns}>
              <div className={style.column}>
                <span className={style.caption}>{t('textEditor.ai.formatBefore')}</span>
                <div className={style.preview} dangerouslySetInnerHTML={{ __html: sanitizeHtml(before) }} />
              </div>
              <div className={style.column}>
                <span className={style.caption}>{t('textEditor.ai.formatAfter')}</span>
                <div className={style.preview} dangerouslySetInnerHTML={{ __html: sanitizeHtml(aiBlogFormat.html) }} />
              </div>
            </div>
            {aiBlogFormat.changes.length > 0 && (
              <ul className={style.changes}>
                {aiBlogFormat.changes.map((change) => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
            )}
            <p className={style.note}>{t('textEditor.ai.formatNote')}</p>
          </div>
        )}
      </Modal>
    </div>
  )
}
