import { RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { MentionUser, Message } from 'types/internal/message'
import { ReactionEmoji } from 'utils/constants/enum'
import style from './SectionMain.module.scss'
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
  onThread: (message: Message) => void
  onChange: (value: string) => void
  onSubmit: (e: React.SubmitEvent) => void
  onEdit: (ulid: string, text: string) => void
  onDelete: (ulid: string) => void
  onReaction: (ulid: string, emoji: ReactionEmoji) => void
}

export default function SectionMain(props: Props): React.JSX.Element {
  const { messageAreaRef, messages, focusUlid, message, mentionUsers, isDisabled, onThread, onChange, onSubmit, onEdit, onDelete, onReaction } = props

  const { t } = useTranslation()

  return (
    <div ref={messageAreaRef} className={style.chat_section_main}>
      {messages.map((msg, index) => (
        <div key={msg.ulid}>
          <DateDivider createdAt={msg.createdAt} prevCreatedAt={index > 0 ? messages[index - 1]?.createdAt : undefined} />
          <MessageItem message={msg} isFocus={msg.ulid === focusUlid} isDisabled={isDisabled} onThread={onThread} onEdit={onEdit} onDelete={onDelete} onReaction={onReaction} />
        </div>
      ))}
      <footer className={style.chat_footer}>
        <form onSubmit={onSubmit}>
          <ChatEditor value={message} mentionUsers={mentionUsers} onChange={onChange} disabled={isDisabled} placeholder={isDisabled ? t('message.loginRequired') : ''} />
        </form>
      </footer>
    </div>
  )
}
