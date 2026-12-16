import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import Button from 'components/parts/Button'
import ButtonClose from 'components/parts/Button/Close'
import Select from 'components/parts/Input/Select'
import style from '../Popup.module.scss'

const MIN_WIDTH = 50
export const MAX_WIDTH = 1200

export interface ImageValues {
  width?: number
  rounded: string
}

interface Props {
  values?: ImageValues
  isEdit?: boolean
  onSubmit: (values: ImageValues) => void
  onCancel: () => void
}

export default function ImageInput(props: Props): React.JSX.Element {
  const { values, isEdit = false, onSubmit, onCancel } = props

  const { t } = useTranslation()

  const [width, setWidth] = useState<string>(values?.width ? String(Math.round(values.width)) : '')
  const [rounded, setRounded] = useState<string>(values?.rounded ?? '')

  const roundedOptions = [
    { label: t('textEditor.roundedNone'), value: '' },
    { label: t('textEditor.roundedSmall'), value: 's' },
    { label: t('textEditor.roundedMedium'), value: 'm' },
    { label: t('textEditor.roundedLarge'), value: 'l' },
  ]

  const handleWidth = (e: ChangeEvent<HTMLInputElement>) => setWidth(e.target.value)
  const handleRounded = (e: ChangeEvent<HTMLSelectElement>) => setRounded(e.target.value)

  const handleSubmit = () => {
    const value = width ? Math.min(Math.max(Math.round(Number(width)), MIN_WIDTH), MAX_WIDTH) : values?.width
    onSubmit({ width: value, rounded })
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleSubmit()
    }
    if (e.key === 'Escape') {
      onCancel()
    }
  }

  return (
    <div className={style.popup}>
      <input
        type="number"
        min={MIN_WIDTH}
        max={MAX_WIDTH}
        value={width}
        className={style.field}
        placeholder={t('textEditor.widthPlaceholder')}
        autoFocus={!isEdit}
        onChange={handleWidth}
        onKeyDown={handleKeyDown}
      />
      <span className={style.unit}>px</span>
      <span className={style.unit}>{t('textEditor.rounded')}</span>
      <Select value={rounded} options={roundedOptions} size="s" onChange={handleRounded} />
      <Button name={isEdit ? t('action.update') : t('textEditor.insert')} color="blue" size="s" onClick={handleSubmit} />
      <ButtonClose title={t('action.close')} size="l" className={style.cancel} onClick={onCancel} />
    </div>
  )
}
