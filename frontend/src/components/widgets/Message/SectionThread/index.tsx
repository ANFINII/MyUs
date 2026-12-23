import { MouseEvent, RefCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { MentionUser, MessageReply } from 'types/internal/message'
import { MessageOut, MessagePollCreateIn } from 'api/schema/media/interaction/message'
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
  selectedMessage: MessageOut | null
  replies: MessageReply[]
  focusUlid: string
  reply: string
  mentionUsers: MentionUser[]
  isDisabled: boolean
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
}

export default function SectionThread(props: Props): React.JSX.Element {
  const { selectedMessage, replies, focusUlid, reply, mentionUsers, isDisabled, threadRef, onClose, onResize, onChange, onSubmit, onEdit, onDelete, onReaction, onVote, onPollClose, onPollCreate } = props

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
        <ButtonClose size="l" className={style.thread_close} onClick={onClose} />
      </div>
      <div className={style.thread_area} data-chat-scroll>
        {selectedMessage && (
          <>
            <MessageItem message={selectedMessage} mentionUsers={mentionUsers} isTop isDisabled={isDisabled} onEdit={onEdit} onDelete={onDelete} onReaction={onReaction} onVote={onVote} onPollClose={onPollClose} onPollCreate={onPollCreate} />
            <Divide label={t('action.reply')} position="left" height="thin" marginV="mv_8" marginH="mh_8" />
          </>
        )}
        {replies.map((r) => (
          <MessageItem key={r.ulid} message={r} mentionUsers={mentionUsers} isFocus={r.ulid === focusUlid} isDisabled={isDisabled} onEdit={onEdit} onDelete={onDelete} onReaction={onReaction} onVote={onVote} onPollClose={onPollClose} onPollCreate={onPollCreate} />
        ))}
        <footer className={style.thread_footer}>
          <form onSubmit={onSubmit}>
            <ChatEditor
              value={reply}
              mentionUsers={mentionUsers}
              disabled={isDisabled}
              placeholder={isDisabled ? t('message.loginRequired') : ''}
              onChange={onChange}
              onPollCreate={onPollCreate}
            />
          </form>
        </footer>
      </div>
    </div>
  )
}
