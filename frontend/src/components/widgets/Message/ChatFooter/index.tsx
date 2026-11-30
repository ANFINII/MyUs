import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MentionUser, MessagePollCreateIn } from 'types/internal/message'
import PollCreateModal from 'components/widgets/Modal/PollCreate'
import style from './ChatFooter.module.scss'
import AiAsk from '../AiAsk'
import ChatEditor from '../ChatEditor'

interface Props {
  value: string
  mentionUsers: MentionUser[]
  isDisabled: boolean
  isAiConnected: boolean
  isAsking: boolean
  onChange: (value: string) => void
  onSubmit: (e: React.SubmitEvent) => void
  onPollCreate: (question: string, poll: MessagePollCreateIn) => void
  onAiAsk: (question: string) => Promise<boolean>
}

export default function ChatFooter(props: Props): React.JSX.Element {
  const { value, mentionUsers, isDisabled, isAiConnected, isAsking, onChange, onSubmit, onPollCreate, onAiAsk } = props

  const { t } = useTranslation()
  const [isModal, setIsModal] = useState<boolean>(false)
  const [isAi, setIsAi] = useState<boolean>(false)

  const handleModal = () => setIsModal(!isModal)
  const handleAi = () => setIsAi(!isAi)

  const handleAiAsk = async (question: string) => {
    const isDone = await onAiAsk(question)
    if (isDone) setIsAi(false)
  }

  const handlePollCreate = (question: string, poll: MessagePollCreateIn) => {
    onPollCreate(question, poll)
    setIsModal(false)
  }

  return (
    <>
      <footer className={style.chat_footer}>
        {isAi && <AiAsk isAsking={isAsking} onAsk={handleAiAsk} onClose={handleAi} />}
        <form onSubmit={onSubmit}>
          <ChatEditor value={value} mentionUsers={mentionUsers} onChange={onChange} disabled={isDisabled} placeholder={isDisabled ? t('message.loginRequired') : ''} isAiDisabled={!isAiConnected} onPoll={handleModal} onAi={handleAi} />
        </form>
      </footer>
      <PollCreateModal open={isModal} onClose={handleModal} onCreate={handlePollCreate} />
    </>
  )
}
