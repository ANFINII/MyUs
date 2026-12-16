import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import Button from 'components/parts/Button'
import ButtonClose from 'components/parts/Button/Close'
import Select from 'components/parts/Input/Select'
import ColorMenu, { COLORS } from '../ColorMenu'
import style from '../Popup.module.scss'

export interface UnderlineValues {
  lineStyle: string
  lineColor: string
}

interface Props {
  onSubmit: (values: UnderlineValues) => void
  onCancel: () => void
}

export default function UnderlineInput(props: Props): React.JSX.Element {
  const { onSubmit, onCancel } = props

  const { t } = useTranslation()

  const [lineStyle, setLineStyle] = useState<string>('solid')
  const [lineColor, setLineColor] = useState<string>(COLORS[0].value)

  const lineStyleOptions = [
    { label: t('textEditor.lineSolid'), value: 'solid' },
    { label: t('textEditor.lineDouble'), value: 'double' },
    { label: t('textEditor.lineDotted'), value: 'dotted' },
    { label: t('textEditor.lineDashed'), value: 'dashed' },
    { label: t('textEditor.lineWavy'), value: 'wavy' },
  ]

  const handleLineStyle = (e: ChangeEvent<HTMLSelectElement>) => setLineStyle(e.target.value)
  const handleSubmit = () => onSubmit({ lineStyle, lineColor })

  return (
    <div className={style.popup}>
      <span className={style.unit}>{t('textEditor.lineStyle')}</span>
      <Select value={lineStyle} options={lineStyleOptions} size="s" onChange={handleLineStyle} />
      <span className={style.unit}>{t('textEditor.lineColor')}</span>
      <ColorMenu value={lineColor} title={t('textEditor.lineColor')} onChange={setLineColor} />
      <Button name={t('textEditor.apply')} color="blue" size="s" onClick={handleSubmit} />
      <ButtonClose title={t('action.close')} size="l" className={style.cancel} onClick={onCancel} />
    </div>
  )
}
