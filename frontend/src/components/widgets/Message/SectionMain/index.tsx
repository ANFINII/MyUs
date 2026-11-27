import { RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { Message } from 'types/internal/message'
import { ReactionEmoji } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { useScrolling } from 'components/hooks/useScrolling'
import style from './SectionMain.module.scss'
import ChatEditor from '../ChatEditor'
import DateDivider from '../DateDivider'
import MessageItem from '../MessageItem'

interface Props {
  messageAreaRef: RefObject<HTMLDivElement | null>
  messages: Message[]
  focusUlid: string
  message: string
  isDisabled: boolean
  onThread: (message: Message) => void
  onChange: (value: string) => void
  onSubmit: (e: React.SubmitEvent) => void
  onEdit: (ulid: string, text: string) => void
  onDelete: (ulid: string) => void
  onReaction: (ulid: string, emoji: ReactionEmoji) => void
}

export default function SectionMain(props: Props): React.JSX.Element {
  const { messageAreaRef, messages, focusUlid, message, isDisabled, onThread, onChange, onSubmit, onEdit, onDelete, onReaction } = props

  const { t } = useTranslation()
  const { isScrollbarShown, handleScroll, handleMouseMove, handleMouseLeave } = useScrolling()

  return (
    <div ref={messageAreaRef} className={cx(style.chat_section_main, isScrollbarShown && style.shown)} onScroll={handleScroll} onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}>
      {messages.map((msg, index) => (
        <div key={msg.ulid}>
          <DateDivider createdAt={msg.createdAt} prevCreatedAt={index > 0 ? messages[index - 1]?.createdAt : undefined} />
          <MessageItem message={msg} isFocus={msg.ulid === focusUlid} isDisabled={isDisabled} onThread={onThread} onEdit={onEdit} onDelete={onDelete} onReaction={onReaction} />
        </div>
      ))}
      <footer className={style.chat_footer}>
        <form onSubmit={onSubmit}>
          <ChatEditor value={message} onChange={onChange} disabled={isDisabled} placeholder={isDisabled ? t('message.loginRequired') : ''} />
        </form>
      </footer>
    </div>
  )
}
