import { ChangeEvent, KeyboardEvent, useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AiProvider } from 'utils/constants/enum'
import ButtonClose from 'components/parts/Button/Close'
import AiProviderSelect from 'components/widgets/AiProviderSelect'
import style from './AiAsk.module.scss'
import MicButton from '../MicButton'
import SendButton from '../SendButton'

const QUESTION_LIMIT = 1000

interface Props {
  isAsking: boolean
  aiProvider?: AiProvider
  aiProviders: AiProvider[]
  onProvider: (provider: AiProvider) => void
  onAsk: (question: string) => void
  onClose: () => void
}

export default function AiAsk(props: Props): React.JSX.Element {
  const { isAsking, aiProvider, aiProviders, onProvider, onAsk, onClose } = props

  const { t } = useTranslation()
  const [question, setQuestion] = useState<string>('')

  const isDisabled = isAsking || question.trim() === ''

  const handleQuestion = (e: ChangeEvent<HTMLTextAreaElement>) => setQuestion(e.target.value)

  const handleSpeechResult = useCallback((transcript: string) => setQuestion((q) => (q + transcript).slice(0, QUESTION_LIMIT)), [])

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
        <span className={style.title}>{t('message.ai.ask')}</span>
        <AiProviderSelect value={aiProvider} providers={aiProviders} color="purple" className={style.provider} onChange={onProvider} />
        <ButtonClose title={t('action.close')} className={style.close} onClick={onClose} />
      </div>
      <div className={style.editor}>
        <textarea value={question} maxLength={QUESTION_LIMIT} rows={1} disabled={isAsking} className={style.input} onChange={handleQuestion} onKeyDown={handleKeyDown} />
        <div className={style.actions}>
          <MicButton disabled={isAsking} onResult={handleSpeechResult} />
          <SendButton title={isAsking ? t('message.ai.asking') : t('message.ai.submit')} color="purple" disabled={isDisabled} onClick={handleAsk} />
        </div>
      </div>
    </div>
  )
}
