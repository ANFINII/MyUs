import { MouseEvent, RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { ChatMessage, ChatReply } from 'types/internal/message'
import { UserMe } from 'types/internal/user'
import cx from 'utils/functions/cx'
import ButtonClose from 'components/parts/Button/Close'
import Divide from 'components/parts/Divide'
import style from './SectionThread.module.scss'
import ChatEditor from '../ChatEditor'
import MessageItem from '../MessageItem'

interface Props {
  user: UserMe
  selectedMessage: ChatMessage | null
  replies: ChatReply[]
  reply: string
  isDisabled: boolean
  threadRef: RefObject<HTMLDivElement | null>
  onClose: () => void
  onResize: (e: MouseEvent) => void
  onChange: (value: string) => void
  onSubmit: (e: React.SubmitEvent) => void
  onEdit: (ulid: string, text: string) => void
  onDelete: (ulid: string) => void
}

export default function SectionThread(props: Props): React.JSX.Element {
  const { user, selectedMessage, replies, reply, isDisabled, threadRef, onClose, onResize, onChange, onSubmit, onEdit, onDelete } = props

  const { t } = useTranslation()

  const isThread = selectedMessage !== null

  return (
    <div ref={threadRef} className={cx(style.chat_section_thread, isThread && style.active)}>
      <div className={style.thread_resize} onMouseDown={onResize} />
      <div className={style.thread_header}>
        <h2>{t('message.thread')}</h2>
        <ButtonClose size="l" className={style.thread_close} onClick={onClose} />
      </div>
      <div className={style.thread_area}>
        {selectedMessage && (
          <>
            <MessageItem user={user} message={selectedMessage} isDisabled={isDisabled} onEdit={onEdit} onDelete={onDelete} />
            <Divide label={t('action.reply')} position="left" height="thin" marginV="mv_8" marginH="mh_8" />
          </>
        )}
        {replies.map((r) => (
          <MessageItem key={r.ulid} user={user} message={r} isDisabled={isDisabled} onEdit={onEdit} onDelete={onDelete} />
        ))}
        <footer className={style.thread_footer}>
          <form onSubmit={onSubmit}>
            <ChatEditor value={reply} onChange={onChange} disabled={isDisabled} placeholder={isDisabled ? t('message.loginRequired') : ''} />
          </form>
        </footer>
      </div>
    </div>
  )
}
