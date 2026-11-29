import { ChangeEvent, KeyboardEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import ButtonClose from 'components/parts/Button/Close'
import style from './AiAsk.module.scss'
import SendButton from '../SendButton'

interface Props {
  isAsking: boolean
  onAsk: (question: string) => void
  onClose: () => void
}

export default function AiAsk(props: Props): React.JSX.Element {
  const { isAsking, onAsk, onClose } = props

  const { t } = useTranslation()
  const [question, setQuestion] = useState<string>('')

  const isDisabled = isAsking || question.trim() === ''

  const handleQuestion = (e: ChangeEvent<HTMLTextAreaElement>) => setQuestion(e.target.value)

  const handleAsk = () => {
    if (isDisabled) return
    onAsk(question.trim())
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing) {
      e.preventDefault()
      handleAsk()
    }
  }

  return (
    <div className={style.ai_ask}>
      <div className={style.head}>
        <span>{t('message.ai.ask')}</span>
        <ButtonClose title={t('message.ai.close')} size="s" onClick={onClose} />
      </div>
      <div className={style.editor}>
        <textarea value={question} maxLength={1000} rows={2} disabled={isAsking} className={style.input} onChange={handleQuestion} onKeyDown={handleKeyDown} />
        <div className={style.actions}>
          <SendButton title={isAsking ? t('message.ai.asking') : t('message.ai.submit')} color="purple" disabled={isDisabled} onClick={handleAsk} />
        </div>
      </div>
    </div>
  )
}
