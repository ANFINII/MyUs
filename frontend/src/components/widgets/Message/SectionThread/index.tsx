import { MouseEvent, RefCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { MentionUser, Message, MessagePollCreateIn, MessageReply } from 'types/internal/message'
import { ReactionEmoji } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import ButtonClose from 'components/parts/Button/Close'
import Divide from 'components/parts/Divide'
import IconArrow from 'components/parts/Icon/Arrow'
import Resizer from 'components/parts/Resizer'
import style from './SectionThread.module.scss'
import ChatEditor from '../ChatEditor'
import MessageItem from '../MessageItem'

interface Props {
  selectedMessage: Message | null
  replies: MessageReply[]
  focusUlid: string
  reply: string
  mentionUsers: MentionUser[]
  isDisabled: boolean
  isAiConnected: boolean
  isAsking: boolean
  threadRef: RefCallback<HTMLDivElement>
  onClose: () => void
  onResize: (e: MouseEvent) => void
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

export default function SectionThread(props: Props): React.JSX.Element {
  const { selectedMessage, replies, focusUlid, reply, mentionUsers, isDisabled, isAiConnected, isAsking, threadRef, onClose, onResize, onChange, onSubmit, onEdit, onDelete, onReaction, onVote, onPollClose, onPollCreate, onAiAsk } = props

  const { t } = useTranslation()

  const isThread = selectedMessage !== null

  return (
    <div ref={threadRef} className={cx(style.chat_section_thread, isThread && style.active)}>
      <Resizer position="left" onResize={onResize} />
      <div className={style.thread_header}>
        <button type="button" className={style.thread_back} title={t('status.back')} onClick={onClose}>
          <IconArrow size="18" type="left" />
        </button>
        <h2>{t('message.thread')}</h2>
        <ButtonClose className={style.thread_close} onClick={onClose} />
      </div>
      <div className={style.thread_area}>
        {selectedMessage && (
          <>
            <MessageItem message={selectedMessage} isTop isDisabled={isDisabled} onEdit={onEdit} onDelete={onDelete} onReaction={onReaction} onVote={onVote} onPollClose={onPollClose} />
            <Divide label={t('action.reply')} position="left" height="thin" marginV="mv_8" marginH="mh_8" />
          </>
        )}
        {replies.map((r) => (
          <MessageItem key={r.ulid} message={r} isFocus={r.ulid === focusUlid} isDisabled={isDisabled} onEdit={onEdit} onDelete={onDelete} onReaction={onReaction} onVote={onVote} onPollClose={onPollClose} />
        ))}
        <footer className={style.thread_footer}>
          <form onSubmit={onSubmit}>
            <ChatEditor
              value={reply}
              mentionUsers={mentionUsers}
              disabled={isDisabled}
              placeholder={isDisabled ? t('message.loginRequired') : ''}
              isAiConnected={isAiConnected}
              isAsking={isAsking}
              onChange={onChange}
              onPollCreate={onPollCreate}
              onAiAsk={onAiAsk}
            />
          </form>
        </footer>
      </div>
    </div>
  )
}
