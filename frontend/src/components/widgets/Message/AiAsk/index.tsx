import { ChangeEvent, KeyboardEvent, useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AiProvider } from 'utils/constants/enum'
import { MESSAGE_LINK_MAX, messageLinkUlid } from 'utils/functions/media/chat'
import { useMessageLinks } from 'components/hooks/useMessageLinks'
import ButtonClose from 'components/parts/Button/Close'
import AiProviderSelect from 'components/widgets/AiProviderSelect'
import style from './AiAsk.module.scss'
import MessageLink from '../MessageLink'
import MicButton from '../MicButton'
import SendButton from '../SendButton'

const QUESTION_LIMIT = 1000
const URL_PATTERN = /https?:\/\/\S+/g

interface Props {
  isAsking: boolean
  aiProvider?: AiProvider
  aiProviders: AiProvider[]
  onProvider: (provider: AiProvider) => void
  onAsk: (question: string, messageUlids: string[]) => void
  onClose: () => void
}

export default function AiAsk(props: Props): React.JSX.Element {
  const { isAsking, aiProvider, aiProviders, onProvider, onAsk, onClose } = props

  const { t } = useTranslation()
  const [question, setQuestion] = useState<string>('')
  const [hrefs, setHrefs] = useState<string[]>([])
  const { links, handleLinkClick } = useMessageLinks(hrefs.map((href) => `<a href="${href}"></a>`).join(''))

  const isDisabled = isAsking || question.trim() === ''

  const handleQuestion = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const found = (e.target.value.match(URL_PATTERN) ?? []).filter((url) => messageLinkUlid(url))
    if (found.length === 0) return setQuestion(e.target.value)
    setHrefs([...new Set([...hrefs, ...found])].slice(0, MESSAGE_LINK_MAX))
    setQuestion(found.reduce((text, url) => text.replace(url, ''), e.target.value))
  }

  const handleLinkRemove = (href: string) => setHrefs(hrefs.filter((h) => h !== href))

  const handleSpeechResult = useCallback((transcript: string) => setQuestion((q) => (q + transcript).slice(0, QUESTION_LIMIT)), [])

  const handleAsk = () => {
    if (isDisabled) return
    onAsk(question.trim(), hrefs.map(messageLinkUlid))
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
        {links.length > 0 && (
          <div className={style.links} onClick={handleLinkClick}>
            {links.map((l) => (
              <div key={l.href} className={style.link}>
                <MessageLink href={l.href} link={l.link} />
                <ButtonClose title={t('action.delete')} className={style.link_close} onClick={() => handleLinkRemove(l.href)} />
              </div>
            ))}
          </div>
        )}
        <div className={style.actions}>
          <MicButton disabled={isAsking} onResult={handleSpeechResult} />
          <SendButton title={isAsking ? t('message.ai.asking') : t('message.ai.submit')} color="purple" disabled={isDisabled} onClick={handleAsk} />
        </div>
      </div>
    </div>
  )
}
