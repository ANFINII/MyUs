import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Editor } from '@tiptap/react'
import { AiBlogFormatKind, AiProvider } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { markChangedBlocks } from 'utils/functions/media/blog'
import { sanitizeHtml } from 'utils/functions/sanitize'
import { useAi } from 'components/hooks/useAi'
import IconAi from 'components/parts/Icon/Ai'
import CheckBox from 'components/parts/Input/CheckBox'
import ToggleField from 'components/parts/Input/ToggleField'
import Modal from 'components/parts/Modal'
import style from './Format.module.scss'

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
  const [kinds, setKinds] = useState<AiBlogFormatKind[]>([AiBlogFormatKind.Heading, AiBlogFormatKind.List, AiBlogFormatKind.Paragraph, AiBlogFormatKind.Emphasis])

  const handleModal = () => {
    setBefore(editor.getHTML())
    setIsModal(true)
  }

  const handleClose = () => {
    setIsModal(false)
    handleAiBlogFormatClear()
  }

  const handleKeep = () => setIsTextKeep(!isTextKeep)
  const handleKind = (kind: AiBlogFormatKind) => setKinds(kinds.includes(kind) ? kinds.filter((k) => k !== kind) : [...kinds, kind])

  const handleFormat = async () => await handleAiBlogFormat(before, kinds, isTextKeep)

  const handleApply = () => {
    if (!aiBlogFormat) return
    editor.chain().focus().setContent(aiBlogFormat.html, { emitUpdate: true }).run()
    handleClose()
  }

  const actions = [
    { name: t('textEditor.ai.formatApply'), color: 'blue' as const, disabled: !aiBlogFormat, onClick: handleApply },
    {
      name: t(aiBlogFormat ? 'textEditor.ai.formatRetry' : 'textEditor.ai.format'),
      color: 'white' as const,
      loading: isAsking,
      disabled: kinds.length === 0,
      onClick: handleFormat,
    },
    { name: t('action.cancel'), color: 'white' as const, onClick: handleClose },
  ]

  return (
    <div className={style.format}>
      <p className={style.note}>{t('textEditor.ai.formatGuide')}</p>
      <button type="button" className={style.open} onClick={handleModal}>
        <IconAi size="14" />
        {t('textEditor.ai.formatTitle')}
      </button>
      <Modal open={isModal} title={t('textEditor.ai.formatTitle')} size="xl" actions={actions} onClose={handleClose}>
        <div className={style.modal}>
          <div className={style.columns}>
            <div className={style.column}>
              <span className={style.caption}>{t('textEditor.ai.formatBefore')}</span>
              <div className={style.preview} dangerouslySetInnerHTML={{ __html: sanitizeHtml(before) }} />
            </div>
            <div className={style.column}>
              <span className={cx(style.caption, style.caption_after)}>{t('textEditor.ai.formatAfter')}</span>
              {aiBlogFormat ? (
                <div className={cx(style.preview, style.preview_after)} dangerouslySetInnerHTML={{ __html: sanitizeHtml(markChangedBlocks(aiBlogFormat.html, before)) }} />
              ) : (
                <div className={cx(style.preview, style.preview_after, style.preview_empty)}>{t('textEditor.ai.formatEmpty')}</div>
              )}
            </div>
            <div className={style.side}>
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
            </div>
          </div>
          <div className={style.footer}>
            <ToggleField label={t('textEditor.ai.formatKeep')} isActive={isTextKeep} onClick={handleKeep} />
            <span>{t(isTextKeep ? 'textEditor.ai.formatKeepOn' : 'textEditor.ai.formatKeepOff')}</span>
            <span>{t('textEditor.ai.formatNote')}</span>
          </div>
        </div>
      </Modal>
    </div>
  )
}
