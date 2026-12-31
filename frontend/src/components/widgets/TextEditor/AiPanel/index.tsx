import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Editor } from '@tiptap/react'
import { BlogAiEditOut } from 'api/schema/media'
import { AiBlogEditKind, AiProvider } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { findTextRange, selectionHtml } from 'utils/functions/media/blog'
import { useAi } from 'components/hooks/useAi'
import { useToast } from 'components/hooks/useToast'
import Button from 'components/parts/Button'
import AiProviderSelect from 'components/widgets/AiProviderSelect'
import Design from './Design'
import Format from './Format'
import Note from './Note'
import Write from './Write'
import style from './AiPanel.module.scss'
import { setAiHighlight } from '../AiHighlight'

export type TabType = 'write' | 'proofread' | 'format' | 'design'
type ScopeType = 'all' | 'selection'
type FilterType = 'all' | AiBlogEditKind

const KINDS = [AiBlogEditKind.Typo, AiBlogEditKind.Notation, AiBlogEditKind.Clarity, AiBlogEditKind.Structure]

interface Props {
  editor: Editor
  context: string
  provider?: AiProvider
  providers: AiProvider[]
  tab: TabType
  onTab: (tab: TabType) => void
  onProvider: (provider: AiProvider) => void
}

export default function AiPanel(props: Props): React.JSX.Element {
  const { editor, context, provider, providers, tab, onTab, onProvider } = props

  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { isAsking, aiBlogProvider, aiBlogEdits, handleAiBlogProofread, handleAiBlogEditClear, handleAiBlogEditRemove } = useAi({ provider })
  const [selected, setSelected] = useState<number>(-1)
  const [scope, setScope] = useState<ScopeType>('all')
  const [filter, setFilter] = useState<FilterType>('all')
  const [note, setNote] = useState<string>('')

  const applicableEdits = aiBlogEdits.filter((e) => e.kind !== AiBlogEditKind.Structure)
  const items = aiBlogEdits.map((edit, index) => ({ edit, index })).filter((item) => filter === 'all' || item.edit.kind === filter)

  useEffect(() => {
    setAiHighlight(
      editor,
      aiBlogEdits.map((edit, index) => ({ text: edit.before, kind: edit.kind, isActive: index === selected })),
    )
  }, [editor, aiBlogEdits, selected])

  const handleProofread = async () => {
    const html = scope === 'selection' ? selectionHtml(editor) : editor.getHTML()
    if (html === '') return handleToast(t('textEditor.ai.selectionEmpty'), true)
    setSelected(-1)
    await handleAiBlogProofread(html, note.trim())
  }

  const handleSelect = (edit: BlogAiEditOut, index: number) => {
    setSelected(index)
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
      {providers.length > 1 && (
        <div className={style.provider}>
          <AiProviderSelect value={provider} providers={providers} onChange={onProvider} />
        </div>
      )}
      <div className={style.tabs}>
        <button type="button" className={cx(style.tab, tab === 'write' && style.tab_active)} onClick={() => onTab('write')}>
          {t('textEditor.ai.tabWrite')}
        </button>
        <button type="button" className={cx(style.tab, tab === 'proofread' && style.tab_active)} onClick={() => onTab('proofread')}>
          {t('textEditor.ai.tabProofread')}
        </button>
        <button type="button" className={cx(style.tab, tab === 'format' && style.tab_active)} onClick={() => onTab('format')}>
          {t('textEditor.ai.tabFormat')}
        </button>
        <button type="button" className={cx(style.tab, tab === 'design' && style.tab_active)} onClick={() => onTab('design')}>
          {t('textEditor.ai.tabDesign')}
        </button>
      </div>
      {tab === 'write' && <Write editor={editor} context={context} provider={provider} />}
      {tab === 'format' && <Format editor={editor} provider={provider} />}
      {tab === 'design' && <Design editor={editor} provider={provider} />}
      {tab === 'proofread' && (
        <div className={style.body}>
          <div className={style.row}>
            <span className={style.label}>{t('textEditor.ai.scope')}</span>
            <button type="button" className={cx(style.scope, scope === 'all' && style.scope_active)} onClick={() => setScope('all')}>
              {t('textEditor.ai.scopeAll')}
            </button>
            <button type="button" className={cx(style.scope, scope === 'selection' && style.scope_active)} onClick={() => setScope('selection')}>
              {t('textEditor.ai.scopeSelection')}
            </button>
            <span className={style.space} />
            <Button name={t(aiBlogEdits.length > 0 ? 'textEditor.ai.retry' : 'textEditor.ai.proofread')} color="purple" size="s" loading={isAsking} onClick={handleProofread} />
          </div>
          <Note value={note} onChange={setNote} />
          {aiBlogEdits.length > 0 && (
            <div className={style.filters}>
              <button type="button" className={cx(style.filter, filter === 'all' && style.filter_active)} onClick={() => setFilter('all')}>
                {t('textEditor.ai.filterAll')} {aiBlogEdits.length}
              </button>
              {KINDS.filter((kind) => aiBlogEdits.some((e) => e.kind === kind)).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  className={cx(style.kind, style[`kind_${kind.toLowerCase()}`], filter === kind && style.kind_active)}
                  onClick={() => setFilter(kind)}
                >
                  {t(`textEditor.ai.kind.${kind}`)}
                </button>
              ))}
            </div>
          )}
          {items.map(({ edit, index }) => (
            <div key={`${edit.kind}-${edit.before}`} className={cx(style.card, selected === index && style.card_active)}>
              <div className={style.card_head}>
                <span className={cx(style.kind, style[`kind_${edit.kind.toLowerCase()}`])}>{t(`textEditor.ai.kind.${edit.kind}`)}</span>
                <span className={style.reason}>{edit.reason}</span>
              </div>
              <button type="button" className={style.text} onClick={() => handleSelect(edit, index)}>
                <span className={style.before}>{edit.before}</span>
                {edit.after !== '' && <span className={style.after}>{edit.after}</span>}
              </button>
              <div className={style.actions}>
                <Button name={t('textEditor.ai.ignore')} size="s" onClick={() => handleAiBlogEditRemove(index)} />
                {edit.kind !== AiBlogEditKind.Structure && (
                  <Button name={t('textEditor.ai.apply')} color="purple" size="s" onClick={() => handleApply(edit, index)} />
                )}
              </div>
            </div>
          ))}
          {applicableEdits.length > 0 && (
            <div className={style.actions}>
              <Button name={t('textEditor.ai.ignoreAll')} size="s" onClick={handleAiBlogEditClear} />
              <Button name={t('textEditor.ai.applyAll')} color="purple" size="s" onClick={handleApplyAll} />
            </div>
          )}
          <p className={style.note}>{aiBlogProvider ? t('textEditor.ai.noteDone', { provider: aiBlogProvider }) : t('textEditor.ai.note')}</p>
        </div>
      )}
    </div>
  )
}
