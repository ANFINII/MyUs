import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Editor } from '@tiptap/react'
import { AiBlogFormatKind, AiProvider } from 'utils/constants/enum'
import { useAi } from 'components/hooks/useAi'
import Button from 'components/parts/Button'
import CheckBox from 'components/parts/Input/CheckBox'
import ToggleField from 'components/parts/Input/ToggleField'
import style from './Format.module.scss'
import Compare from '../Compare'
import Note from '../Note'

const KINDS = [AiBlogFormatKind.Heading, AiBlogFormatKind.List, AiBlogFormatKind.Paragraph, AiBlogFormatKind.Emphasis, AiBlogFormatKind.Line]

interface Props {
  editor: Editor
  provider?: AiProvider
}

export default function Format(props: Props): React.JSX.Element {
  const { editor, provider } = props

  const { t } = useTranslation()
  const { isAsking, aiBlogFormat, handleAiBlogFormat, handleAiBlogFormatClear } = useAi({ provider })
  const [isModal, setIsModal] = useState<boolean>(false)
  const [isTextKeep, setIsTextKeep] = useState<boolean>(true)
  const [before, setBefore] = useState<string>('')
  const [note, setNote] = useState<string>('')
  const [kinds, setKinds] = useState<AiBlogFormatKind[]>([AiBlogFormatKind.Heading, AiBlogFormatKind.List, AiBlogFormatKind.Paragraph, AiBlogFormatKind.Emphasis])

  const handleKeep = () => setIsTextKeep(!isTextKeep)
  const handleFormat = async () => await handleAiBlogFormat(before, kinds, isTextKeep, note.trim())
  const handleKind = (kind: AiBlogFormatKind) => setKinds(kinds.includes(kind) ? kinds.filter((k) => k !== kind) : [...kinds, kind])

  const handleModal = () => {
    setBefore(editor.getHTML())
    setIsModal(true)
  }

  const handleClose = () => {
    setIsModal(false)
    handleAiBlogFormatClear()
  }

  const handleApply = () => {
    if (!aiBlogFormat) return
    editor.chain().focus().setContent(aiBlogFormat.html, { emitUpdate: true }).run()
    handleClose()
  }

  const actions = [
    { name: t('textEditor.ai.formatApply'), color: 'purple' as const, disabled: !aiBlogFormat, onClick: handleApply },
    {
      name: t(aiBlogFormat ? 'textEditor.ai.formatRetry' : 'textEditor.ai.format'),
      color: 'purple' as const,
      loading: isAsking,
      disabled: kinds.length === 0,
      onClick: handleFormat,
    },
    { name: t('action.cancel'), color: 'white' as const, onClick: handleClose },
  ]

  return (
    <div className={style.format}>
      <p className={style.note}>{t('textEditor.ai.formatGuide')}</p>
      <Note value={note} onChange={setNote} />
      <Button name={t('textEditor.ai.formatTitle')} color="purple" size="s" className={style.open} onClick={handleModal} />
      <Compare
        open={isModal}
        title={t('textEditor.ai.formatTitle')}
        before={before}
        after={aiBlogFormat?.html}
        afterCaption={t('textEditor.ai.formatAfter')}
        emptyText={t('textEditor.ai.formatEmpty')}
        isMark
        actions={actions}
        side={
          <>
            <Note value={note} onChange={setNote} />
            <span className={style.caption}>{t('textEditor.ai.formatKinds')}</span>
            {KINDS.map((kind) => (
              <div key={kind} className={style.kind}>
                <CheckBox label={t(`textEditor.ai.formatKind.${kind}`)} checked={kinds.includes(kind)} onChange={() => handleKind(kind)} />
                <span className={style.hint}>{t(`textEditor.ai.formatHint.${kind}`)}</span>
              </div>
            ))}
            {aiBlogFormat && aiBlogFormat.changes.length > 0 && (
              <>
                <span className={style.caption}>{t('textEditor.ai.formatChanges')}</span>
                <ul className={style.list}>
                  {aiBlogFormat.changes.map((change) => (
                    <li key={change}>{change}</li>
                  ))}
                </ul>
              </>
            )}
          </>
        }
        footer={
          <>
            <ToggleField label={t('textEditor.ai.formatKeep')} isActive={isTextKeep} onClick={handleKeep} />
            <span>{t(isTextKeep ? 'textEditor.ai.formatKeepOn' : 'textEditor.ai.formatKeepOff')}</span>
            <span>{t('textEditor.ai.formatNote')}</span>
          </>
        }
        onClose={handleClose}
      />
    </div>
  )
}
