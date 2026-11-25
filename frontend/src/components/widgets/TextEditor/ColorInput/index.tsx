import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import style from './ColorInput.module.scss'
import ColorMenu, { COLORS } from '../ColorMenu'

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
    <div className={style.color}>
      <span className={style.unit}>{t('textEditor.color')}</span>
      <ColorMenu value={color} title={t('textEditor.color')} onChange={setColor} />
      <button type="button" className={style.submit} onClick={handleSubmit}>
        {t('textEditor.apply')}
      </button>
      <button type="button" className={style.cancel} onClick={onCancel}>
        ✕
      </button>
    </div>
  )
}
