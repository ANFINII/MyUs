import { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import style from './Note.module.scss'

interface Props {
  value: string
  onChange: (value: string) => void
}

export default function Note(props: Props): React.JSX.Element {
  const { value, onChange } = props

  const { t } = useTranslation()

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => onChange(e.target.value)

  return <textarea value={value} maxLength={500} rows={2} placeholder={t('textEditor.ai.notePlaceholder')} className={style.note} onChange={handleChange} />
}
