import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Editor } from '@tiptap/react'
import { BlogAiEditOut } from 'api/schema/media'
import { AiBlogEditKind } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { findTextRange } from 'utils/functions/media/blog'
import { useAi } from 'components/hooks/useAi'
import { useToast } from 'components/hooks/useToast'
import Button from 'components/parts/Button'
import ButtonClose from 'components/parts/Button/Close'
import Tabs from 'components/parts/Tabs'
import Format from './Format'
import style from './AiPanel.module.scss'

type TabType = 'proofread' | 'format'

interface Props {
  editor: Editor
  onClose: () => void
}

export default function AiPanel(props: Props): React.JSX.Element {
  const { editor, onClose } = props

  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { isAsking, aiBlogEdits, handleAiBlogProofread, handleAiBlogEditClear, handleAiBlogEditRemove } = useAi()
  const [tab, setTab] = useState<TabType>('proofread')

  const tabItems = [
    { key: 'proofread' as const, label: t('textEditor.ai.tabProofread') },
    { key: 'format' as const, label: t('textEditor.ai.tabFormat') },
  ]

  const applicableEdits = aiBlogEdits.filter((e) => e.kind !== AiBlogEditKind.Structure)

  const handleProofread = async () => await handleAiBlogProofread(editor.getHTML())

  const handleSelect = (edit: BlogAiEditOut) => {
    const range = findTextRange(editor, edit.before)
    if (!range) return
    editor.chain().focus().setTextSelection(range).scrollIntoView().run()
  }

  const replaceText = (edit: BlogAiEditOut): boolean => {
    const range = findTextRange(editor, edit.before)
    if (!range) return false
    editor.view.dispatch(editor.state.tr.insertText(edit.after, range.from, range.to))
    return true
  }

  const handleApply = (edit: BlogAiEditOut, index: number) => {
    if (!replaceText(edit)) handleToast(t('textEditor.ai.notFound'), true)
    handleAiBlogEditRemove(index)
  }

  const handleApplyAll = () => {
    const failedCount = applicableEdits.filter((e) => !replaceText(e)).length
    if (failedCount > 0) handleToast(t('textEditor.ai.notFound'), true)
    handleAiBlogEditClear()
  }

  return (
    <div className={style.panel}>
      <div className={style.head}>
        <span>{t('textEditor.ai.title')}</span>
        <ButtonClose title={t('action.close')} onClick={onClose} />
      </div>
      <Tabs items={tabItems} selected={tab} onSelect={setTab} />
      {tab === 'format' && <Format editor={editor} />}
      {tab === 'proofread' && (
        <div className={style.body}>
          <Button name={t(aiBlogEdits.length > 0 ? 'textEditor.ai.retry' : 'textEditor.ai.proofread')} color="purple" size="s" loading={isAsking} onClick={handleProofread} />
          {aiBlogEdits.map((edit, i) => (
            <div key={`${edit.kind}-${edit.before}`} className={style.card}>
              <div className={style.card_head}>
                <span className={cx(style.kind, style[`kind_${edit.kind.toLowerCase()}`])}>{t(`textEditor.ai.kind.${edit.kind}`)}</span>
                <span className={style.reason}>{edit.reason}</span>
              </div>
              <button type="button" className={style.text} onClick={() => handleSelect(edit)}>
                <span className={style.before}>{edit.before}</span>
                {edit.after !== '' && <span className={style.after}>{edit.after}</span>}
              </button>
              <div className={style.actions}>
                {edit.kind !== AiBlogEditKind.Structure && <Button name={t('textEditor.ai.apply')} color="purple" size="s" onClick={() => handleApply(edit, i)} />}
                <Button name={t('textEditor.ai.ignore')} size="s" onClick={() => handleAiBlogEditRemove(i)} />
              </div>
            </div>
          ))}
          {applicableEdits.length > 0 && (
            <div className={style.actions}>
              <Button name={t('textEditor.ai.applyAll')} color="purple" size="s" onClick={handleApplyAll} />
              <Button name={t('textEditor.ai.ignoreAll')} size="s" onClick={handleAiBlogEditClear} />
            </div>
          )}
          <p className={style.note}>{t('textEditor.ai.note')}</p>
        </div>
      )}
    </div>
  )
}
