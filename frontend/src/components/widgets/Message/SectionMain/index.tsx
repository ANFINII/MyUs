import { RefObject, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MentionUser, Message, MessagePollCreateIn } from 'types/internal/message'
import { ReactionEmoji } from 'utils/constants/enum'
import PollCreateModal from 'components/widgets/Modal/PollCreate'
import style from './SectionMain.module.scss'
import AiAsk from '../AiAsk'
import ChatEditor from '../ChatEditor'
import DateDivider from '../DateDivider'
import MessageItem from '../MessageItem'

interface Props {
  messageAreaRef: RefObject<HTMLDivElement | null>
  messages: Message[]
  focusUlid: string
  message: string
  mentionUsers: MentionUser[]
  isDisabled: boolean
  isAiConnected: boolean
  isAsking: boolean
  onThread: (message: Message) => void
  onChange: (value: string) => void
  onSubmit: (e: React.SubmitEvent) => void
  onEdit: (ulid: string, text: string) => void
  onDelete: (ulid: string) => void
  onReaction: (ulid: string, emoji: ReactionEmoji) => void
  onVote: (ulid: string, optionUlids: string[]) => void
  onPollClose: (ulid: string) => void
  onPollCreate: (question: string, poll: MessagePollCreateIn) => void
  onAiAsk: (question: string) => Promise<boolean>
}

export default function SectionMain(props: Props): React.JSX.Element {
  const { messageAreaRef, messages, focusUlid, message, mentionUsers, isDisabled, isAiConnected, isAsking, onThread, onChange, onSubmit, onEdit, onDelete, onReaction, onVote, onPollClose, onPollCreate, onAiAsk } = props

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
    <div ref={messageAreaRef} className={style.chat_section_main}>
      {messages.map((msg, index) => (
        <div key={msg.ulid}>
          <DateDivider createdAt={msg.createdAt} prevCreatedAt={index > 0 ? messages[index - 1]?.createdAt : undefined} />
          <MessageItem message={msg} isFocus={msg.ulid === focusUlid} isTop={index === 0} isDisabled={isDisabled} onThread={onThread} onEdit={onEdit} onDelete={onDelete} onReaction={onReaction} onVote={onVote} onPollClose={onPollClose} />
        </div>
      ))}
      <footer className={style.chat_footer}>
        {isAi && <AiAsk isAsking={isAsking} onAsk={handleAiAsk} onClose={handleAi} />}
        <form onSubmit={onSubmit}>
          <ChatEditor value={message} mentionUsers={mentionUsers} onChange={onChange} disabled={isDisabled} placeholder={isDisabled ? t('message.loginRequired') : ''} isAiDisabled={!isAiConnected} onPoll={handleModal} onAi={handleAi} />
        </form>
      </footer>
      <PollCreateModal open={isModal} onClose={handleModal} onCreate={handlePollCreate} />
    </div>
  )
}
