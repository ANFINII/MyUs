import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import Button from 'components/parts/Button'
import ButtonClose from 'components/parts/Button/Close'
import Select from 'components/parts/Select'
import ColorMenu, { COLORS } from '../ColorMenu'
import style from '../Popup.module.scss'

export interface LineValues {
  linePlace: string
  lineStyle: string
  lineColor: string
}

interface Props {
  isLine: boolean
  onSubmit: (values: LineValues) => void
  onRemove: () => void
  onCancel: () => void
}

export default function LineInput(props: Props): React.JSX.Element {
  const { isLine, onSubmit, onRemove, onCancel } = props

  const { t } = useTranslation()

  const [linePlace, setLinePlace] = useState<string>('bottom')
  const [lineStyle, setLineStyle] = useState<string>('solid')
  const [lineColor, setLineColor] = useState<string>(COLORS[0].value)

  const linePlaceOptions = [
    { label: t('textEditor.lineBottom'), value: 'bottom' },
    { label: t('textEditor.lineLeft'), value: 'left' },
    { label: t('textEditor.lineDivider'), value: 'divider' },
  ]

  const lineStyleOptions = [
    { label: t('textEditor.lineSolid'), value: 'solid' },
    { label: t('textEditor.lineDouble'), value: 'double' },
    { label: t('textEditor.lineDotted'), value: 'dotted' },
    { label: t('textEditor.lineDashed'), value: 'dashed' },
    ...(linePlace === 'bottom' ? [{ label: t('textEditor.lineAccent'), value: 'accent' }] : []),
  ]

  const handleLinePlace = (e: ChangeEvent<HTMLSelectElement>) => {
    setLinePlace(e.target.value)
    setLineStyle('solid')
  }

  const handleLineStyle = (e: ChangeEvent<HTMLSelectElement>) => setLineStyle(e.target.value)
  const handleSubmit = () => onSubmit({ linePlace, lineStyle, lineColor })

  return (
    <div className={style.popup}>
      <span className={style.unit}>{t('textEditor.linePlace')}</span>
      <Select value={linePlace} options={linePlaceOptions} className={style.select} onChange={handleLinePlace} />
      <span className={style.unit}>{t('textEditor.lineStyle')}</span>
      <Select value={lineStyle} options={lineStyleOptions} className={style.select} onChange={handleLineStyle} />
      <span className={style.unit}>{t('textEditor.lineColor')}</span>
      <ColorMenu value={lineColor} title={t('textEditor.lineColor')} onChange={setLineColor} />
      <button type="button" className={style.submit} onClick={handleSubmit}>
        {t('textEditor.apply')}
      </button>
      {isLine && (
        <Button name={t('action.remove')} color="white" size="s" onClick={onRemove} />
      )}
      <ButtonClose title={t('action.close')} size="l" className={style.cancel} onClick={onCancel} />
    </div>
  )
}
