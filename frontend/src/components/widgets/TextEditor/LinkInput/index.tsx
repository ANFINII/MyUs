import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import Button from 'components/parts/Button'
import ButtonClose from 'components/parts/Button/Close'
import style from '../Popup.module.scss'

interface Props {
  onSubmit: (url: string) => void
  onCancel: () => void
}

export default function LinkInput(props: Props): React.JSX.Element {
  const { onSubmit, onCancel } = props

  const { t } = useTranslation()

  const inputRef = useRef<HTMLInputElement>(null)

  const handleSubmit = () => {
    const url = inputRef.current?.value.trim()
    if (!url) return
    onSubmit(url)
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
      <input ref={inputRef} type="url" className={style.field} placeholder={t('textEditor.urlPlaceholder')} autoFocus onKeyDown={handleKeyDown} />
      <Button name={t('textEditor.insert')} color="blue" size="s" onClick={handleSubmit} />
      <ButtonClose title={t('action.close')} size="l" className={style.cancel} onClick={onCancel} />
    </div>
  )
}
