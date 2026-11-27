import { MouseEvent, RefCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Message, MessageReply } from 'types/internal/message'
import { ReactionEmoji } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { useScrolling } from 'components/hooks/useScrolling'
import ButtonClose from 'components/parts/Button/Close'
import Divide from 'components/parts/Divide'
import IconArrow from 'components/parts/Icon/Arrow'
import style from './SectionThread.module.scss'
import ChatEditor from '../ChatEditor'
import MessageItem from '../MessageItem'

interface Props {
  selectedMessage: Message | null
  replies: MessageReply[]
  focusUlid: string
  reply: string
  isDisabled: boolean
  threadRef: RefCallback<HTMLDivElement>
  onClose: () => void
  onResize: (e: MouseEvent) => void
  onChange: (value: string) => void
  onSubmit: (e: React.SubmitEvent) => void
  onEdit: (ulid: string, text: string) => void
  onDelete: (ulid: string) => void
  onReaction: (ulid: string, emoji: ReactionEmoji) => void
}

export default function SectionThread(props: Props): React.JSX.Element {
  const { selectedMessage, replies, focusUlid, reply, isDisabled, threadRef, onClose, onResize, onChange, onSubmit, onEdit, onDelete, onReaction } = props

  const { t } = useTranslation()
  const { isScrollbarShown, handleScroll, handleMouseMove, handleMouseLeave } = useScrolling()

  const isThread = selectedMessage !== null

  return (
    <div ref={threadRef} className={cx(style.chat_section_thread, isThread && style.active)}>
      <div className={style.thread_resize} onMouseDown={onResize} />
      <div className={style.thread_header}>
        <button type="button" className={style.thread_back} title={t('status.back')} onClick={onClose}>
          <IconArrow size="18" type="left" />
        </button>
        <h2>{t('message.thread')}</h2>
        <ButtonClose className={style.thread_close} onClick={onClose} />
      </div>
      <div className={cx(style.thread_area, isScrollbarShown && style.shown)} onScroll={handleScroll} onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}>
        {selectedMessage && (
          <>
            <MessageItem message={selectedMessage} isDisabled={isDisabled} onEdit={onEdit} onDelete={onDelete} onReaction={onReaction} />
            <Divide label={t('action.reply')} position="left" height="thin" marginV="mv_8" marginH="mh_8" />
          </>
        )}
        {replies.map((r) => (
          <MessageItem key={r.ulid} message={r} isFocus={r.ulid === focusUlid} isDisabled={isDisabled} onEdit={onEdit} onDelete={onDelete} onReaction={onReaction} />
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
