import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Button from 'components/parts/Button'
import ButtonClose from 'components/parts/Button/Close'
import ColorMenu, { COLORS } from '../ColorMenu'
import style from '../Popup.module.scss'

interface Props {
  onSubmit: (color: string) => void
  onCancel: () => void
}

export default function ColorInput(props: Props): React.JSX.Element {
  const { onSubmit, onCancel } = props

  const { t } = useTranslation()

  const [color, setColor] = useState<string>(COLORS[0].value)

  const handleSubmit = () => onSubmit(color)

  return (
    <div className={style.popup}>
      <span className={style.unit}>{t('textEditor.color')}</span>
      <ColorMenu value={color} title={t('textEditor.color')} onChange={setColor} />
      <Button name={t('textEditor.apply')} color="blue" size="s" onClick={handleSubmit} />
      <ButtonClose title={t('action.close')} size="l" className={style.cancel} onClick={onCancel} />
    </div>
  )
}
