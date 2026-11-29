import { ChangeEvent, KeyboardEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import ButtonClose from 'components/parts/Button/Close'
import style from './AiAsk.module.scss'

const QUICK_KEYS = ['summary', 'reply', 'topic'] as const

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

  const handleQuestion = (e: ChangeEvent<HTMLInputElement>) => setQuestion(e.target.value)

  const handleAsk = () => {
    if (isDisabled) return
    onAsk(question.trim())
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) handleAsk()
  }

  const handleQuick = (text: string) => () => {
    setQuestion(text)
    onAsk(text)
  }

  return (
    <div className={style.ai_ask}>
      <div className={style.head}>
        <span>{t('message.ai.ask')}</span>
        <ButtonClose title={t('message.ai.close')} size="s" onClick={onClose} />
      </div>
      <div className={style.row}>
        <input type="text" value={question} placeholder={t('message.ai.placeholder')} maxLength={1000} disabled={isAsking} className={style.input} onChange={handleQuestion} onKeyDown={handleKeyDown} />
        <button type="button" className={style.submit} disabled={isDisabled} onClick={handleAsk}>
          {isAsking ? t('message.ai.asking') : t('message.ai.submit')}
        </button>
      </div>
      <div className={style.quick}>
        {QUICK_KEYS.map((key) => (
          <button key={key} type="button" className={style.chip} disabled={isAsking} onClick={handleQuick(t(`message.ai.quick.${key}`))}>
            {t(`message.ai.quick.${key}`)}
          </button>
        ))}
      </div>
    </div>
  )
}
