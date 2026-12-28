import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Editor } from '@tiptap/react'
import { AiBlogDesignKind, AiBlogDesignMood, AiProvider } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { colorHex } from 'utils/functions/media/blog'
import { useAi } from 'components/hooks/useAi'
import Button from 'components/parts/Button'
import CheckBox from 'components/parts/Input/CheckBox'
import style from './Design.module.scss'
import Compare from '../Compare'
import Note from '../Note'
import { COLORS } from '../../ColorMenu'

const MOODS = [AiBlogDesignMood.Calm, AiBlogDesignMood.Bold, AiBlogDesignMood.Soft]
const KINDS = [AiBlogDesignKind.LeftLine, AiBlogDesignKind.HeadingLine, AiBlogDesignKind.Marker, AiBlogDesignKind.Divider, AiBlogDesignKind.Quote, AiBlogDesignKind.TextColor]

interface Props {
  editor: Editor
  provider?: AiProvider
}

export default function Design(props: Props): React.JSX.Element {
  const { editor, provider } = props

  const { t } = useTranslation()
  const { isAsking, aiBlogDesign, handleAiBlogDesign, handleAiBlogDesignClear } = useAi({ provider })
  const [isModal, setIsModal] = useState<boolean>(false)
  const [color, setColor] = useState<string>(COLORS[7].value)
  const [mood, setMood] = useState<AiBlogDesignMood>(AiBlogDesignMood.Calm)
  const [before, setBefore] = useState<string>('')
  const [note, setNote] = useState<string>('')
  const [kinds, setKinds] = useState<AiBlogDesignKind[]>([AiBlogDesignKind.LeftLine, AiBlogDesignKind.HeadingLine, AiBlogDesignKind.Marker, AiBlogDesignKind.Divider])

  const handleRun = async () => await handleAiBlogDesign(before, color, mood, kinds, note.trim())
  const handleCustom = (e: ChangeEvent<HTMLInputElement>) => setColor(e.target.value)
  const handleKind = (kind: AiBlogDesignKind) => setKinds(kinds.includes(kind) ? kinds.filter((k) => k !== kind) : [...kinds, kind])

  const handleOpen = async () => {
    const html = editor.getHTML()
    setBefore(html)
    setIsModal(true)
    await handleAiBlogDesign(html, color, mood, kinds, note.trim())
  }

  const handleClose = () => {
    setIsModal(false)
    handleAiBlogDesignClear()
  }

  const handleApply = () => {
    if (!aiBlogDesign) return
    editor.chain().focus().setContent(aiBlogDesign.html, { emitUpdate: true }).run()
    handleClose()
  }

  const actions = [
    { name: t('textEditor.ai.formatApply'), color: 'purple' as const, disabled: !aiBlogDesign, onClick: handleApply },
    { name: t('textEditor.ai.design'), color: 'purple' as const, loading: isAsking, disabled: kinds.length === 0, onClick: handleRun },
    { name: t('action.cancel'), color: 'white' as const, onClick: handleClose },
  ]

  return (
    <div className={style.design}>
      <div className={style.section}>
        <span className={style.caption}>{t('textEditor.ai.designColor')}</span>
        <div className={style.colors}>
          {COLORS.map((c) => (
            <button
              key={c.name}
              type="button"
              title={t(`textEditor.${c.name}`)}
              aria-label={t(`textEditor.${c.name}`)}
              className={cx(style.swatch, color === c.value && style.swatch_active)}
              style={{ background: c.value }}
              onClick={() => setColor(c.value)}
            />
          ))}
        </div>
        <label className={style.custom}>
          <input type="color" value={colorHex(color)} onChange={handleCustom} />
          <span>
            {t('textEditor.ai.designCustom')} {color}
          </span>
        </label>
      </div>
      <div className={style.section}>
        <span className={style.caption}>{t('textEditor.ai.designMood')}</span>
        <div className={style.moods}>
          {MOODS.map((m) => (
            <button key={m} type="button" className={cx(style.mood, mood === m && style.mood_active)} onClick={() => setMood(m)}>
              {t(`textEditor.ai.designMoodKind.${m}`)}
            </button>
          ))}
        </div>
      </div>
      <div className={style.section}>
        <span className={style.caption}>{t('textEditor.ai.designKinds')}</span>
        <div className={style.kinds}>
          {KINDS.map((kind) => (
            <CheckBox key={kind} label={t(`textEditor.ai.designKind.${kind}`)} checked={kinds.includes(kind)} onChange={() => handleKind(kind)} />
          ))}
        </div>
      </div>
      <Note value={note} onChange={setNote} />
      <Button name={t('textEditor.ai.design')} color="purple" size="s" className={style.open} disabled={kinds.length === 0} onClick={handleOpen} />
      <Compare
        open={isModal}
        title={t('textEditor.ai.designTitle')}
        before={before}
        after={aiBlogDesign?.html}
        afterCaption={t('textEditor.ai.designAfter')}
        emptyText={t(isAsking ? 'message.ai.asking' : 'textEditor.ai.formatEmpty')}
        actions={actions}
        side={
          <>
            <Note value={note} onChange={setNote} />
            <span className={style.caption}>{t('textEditor.ai.designUsedColor')}</span>
            <span className={style.swatch_used} style={{ background: color }} />
            {aiBlogDesign && aiBlogDesign.changes.length > 0 && (
              <>
                <span className={style.caption}>{t('textEditor.ai.formatChanges')}</span>
                <ul className={style.list}>
                  {aiBlogDesign.changes.map((change) => (
                    <li key={change}>{change}</li>
                  ))}
                </ul>
              </>
            )}
          </>
        }
        footer={<span>{t('textEditor.ai.designNote')}</span>}
        onClose={handleClose}
      />
    </div>
  )
}
