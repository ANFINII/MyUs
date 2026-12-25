import { RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { MentionUser } from 'types/internal/message'
import { MessageOut, MessagePollCreateIn } from 'api/schema/media/interaction/message'
import { ReactionEmoji } from 'utils/constants/enum'
import style from './SectionMain.module.scss'
import ChatEditor from '../ChatEditor'
import DateDivider from '../DateDivider'
import MessageItem from '../MessageItem'

interface Props {
  messageAreaRef: RefObject<HTMLDivElement | null>
  messages: MessageOut[]
  focusUlid: string
  message: string
  mentionUsers: MentionUser[]
  isDisabled: boolean
  onThread: (message: MessageOut) => void
  onChange: (value: string) => void
  onSubmit: (e: React.SubmitEvent) => void
  onEdit: (ulid: string, text: string) => void
  onDelete: (ulid: string) => void
  onReaction: (ulid: string, emoji: ReactionEmoji) => void
  onVote: (ulid: string, optionUlids: string[]) => void
  onPollClose: (ulid: string) => void
  onPollCreate: (question: string, poll: MessagePollCreateIn) => void
}

export default function SectionMain(props: Props): React.JSX.Element {
  const { messageAreaRef, messages, focusUlid, message, mentionUsers, isDisabled, onThread, onChange, onSubmit, onEdit, onDelete, onReaction, onVote, onPollClose, onPollCreate } = props

  const { t } = useTranslation()

  const handleArea = (area: HTMLDivElement) => {
    messageAreaRef.current = area
    let lastHeight = area.scrollHeight

    const footer = area.querySelector('footer')

    const observer = new ResizeObserver(() => {
      if (footer) document.documentElement.style.setProperty('--chat-footer-height', `${footer.offsetHeight}px`)
      const isEnd = lastHeight - area.clientHeight - area.scrollTop <= 1
      lastHeight = area.scrollHeight
      if (isEnd) area.scrollTop = area.scrollHeight
    })

    Array.from(area.children).forEach((child) => observer.observe(child))

    return () => {
      observer.disconnect()
      document.documentElement.style.removeProperty('--chat-footer-height')
      messageAreaRef.current = null
    }
  }

  return (
    <div ref={handleArea} className={style.chat_section_main} data-chat-scroll>
      <div>
        {messages.map((msg, index) => (
          <div key={msg.ulid}>
            <DateDivider createdAt={msg.createdAt} prevCreatedAt={index > 0 ? messages[index - 1]?.createdAt : undefined} />
            <MessageItem message={msg} mentionUsers={mentionUsers} isFocus={msg.ulid === focusUlid} isTop={index === 0} isDisabled={isDisabled} onThread={onThread} onEdit={onEdit} onDelete={onDelete} onReaction={onReaction} onVote={onVote} onPollClose={onPollClose} onPollCreate={onPollCreate} />
          </div>
        ))}
      </div>
      <footer className={style.chat_footer}>
        <form onSubmit={onSubmit}>
          <ChatEditor
            value={message}
            mentionUsers={mentionUsers}
            disabled={isDisabled}
            placeholder={isDisabled ? t('message.loginRequired') : ''}
            onChange={onChange}
            onPollCreate={onPollCreate}
          />
        </form>
      </footer>
    </div>
  )
}
