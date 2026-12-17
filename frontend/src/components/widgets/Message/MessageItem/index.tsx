import { useRef, useState, AnimationEvent, TouchEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { MentionUser, MessageReply } from 'types/internal/message'
import { MessageOut, MessagePollCreateIn } from 'api/schema/media/interaction/message'
import { ReactionEmoji } from 'utils/constants/enum'
import { reactionEmojiMap } from 'utils/constants/map'
import cx from 'utils/functions/cx'
import { bottomSpace, markSelfMentions, messageElementId, messageText, removeMessageLinks, topSpace, isEmptyHtml } from 'utils/functions/media/chat'
import { sanitizeHtml } from 'utils/functions/sanitize'
import { useClickOutside } from 'components/hooks/useClickOutside'
import { useDatetime } from 'components/hooks/useDatetime'
import { useMessageLinks } from 'components/hooks/useMessageLinks'
import { useRouter } from 'components/hooks/useRouter'
import { useUser } from 'components/hooks/useUser'
import ActionButton from 'components/parts/Action/Button'
import Avatar from 'components/parts/Avatar'
import AvatarLink from 'components/parts/Avatar/Link'
import IconChat from 'components/parts/Icon/Chat'
import IconCopy from 'components/parts/Icon/Copy'
import IconEdit from 'components/parts/Icon/Edit'
import IconSmile from 'components/parts/Icon/Smile'
import IconTrash from 'components/parts/Icon/Trash'
import ExternalLink from 'components/widgets/Link/External'
import MediaLink from 'components/widgets/Media/Link'
import DeleteModal from 'components/widgets/Modal/Delete'
import style from './MessageItem.module.scss'
import ChatEditor from '../ChatEditor'
import MessageLink from '../MessageLink'
import MessagePoll from '../MessagePoll'
import MessageSheet from '../MessageSheet'

const REPLY_AUTHOR_MAX = 3
const POPUP_HEIGHT = 120
const LONG_PRESS_MS = 500

interface Props {
  message: MessageOut | MessageReply
  mentionUsers: MentionUser[]
  isFocus?: boolean
  isTop?: boolean
  isDisabled?: boolean
  onThread?: (message: MessageOut) => void
  onEdit?: (ulid: string, text: string) => void
  onDelete?: (ulid: string) => void | Promise<void>
  onReaction?: (ulid: string, emoji: ReactionEmoji) => void
  onVote?: (ulid: string, optionUlids: string[]) => void
  onPollClose?: (ulid: string) => void
  onPollCreate: (question: string, poll: MessagePollCreateIn) => void
}

export default function MessageItem(props: Props): React.JSX.Element {
  const { message, mentionUsers, isFocus = false, isTop = false, isDisabled = false, onThread, onEdit, onDelete, onReaction, onVote, onPollClose, onPollCreate } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { formatTime } = useDatetime()
  const actionRef = useRef<HTMLDivElement>(null)
  const pressRef = useRef<number>(0)
  const isPressRef = useRef<boolean>(false)
  const pickerRef = useRef<HTMLDivElement>(null)
  const pickerTriggerRef = useRef<HTMLButtonElement>(null)
  const [isMenu, setIsMenu] = useState<boolean>(false)
  const [isMenuUp, setIsMenuUp] = useState<boolean>(false)
  const [isPicker, setIsPicker] = useState<boolean>(false)
  const [isPickerUp, setIsPickerUp] = useState<boolean>(false)
  const [isEdit, setIsEdit] = useState<boolean>(false)
  const [isEdited, setIsEdited] = useState<boolean>(false)
  const [isModal, setIsModal] = useState<boolean>(false)
  const [isDeleting, setIsDeleting] = useState<boolean>(false)
  const [isSheet, setIsSheet] = useState<boolean>(false)
  const [editText, setEditText] = useState<string>(message.text)
  const { links, mediaLinks, externalLinks, handleLinkClick } = useMessageLinks(message.text)

  useClickOutside({ actionRef: pickerRef, triggerRef: pickerTriggerRef, isActive: isPicker, onClick: () => setIsPicker(false) })

  const chatUlid = String(router.query.ulid ?? '')
  const linkPath = 'parentUlid' in message ? `/media/chat/${chatUlid}/thread/${message.parentUlid}/${message.ulid}` : `/media/chat/${chatUlid}/message/${message.ulid}`
  const isOwner = message.author.ulid === user.ulid
  const text = removeMessageLinks(message.text, [...links.map((l) => l.href), ...mediaLinks.map((item) => item.href), ...externalLinks.map((item) => item.href)])

  const isPopupUp = (): boolean => {
    if (!actionRef.current) return false
    const bottom = bottomSpace(actionRef.current)
    return bottom < POPUP_HEIGHT && topSpace(actionRef.current) > bottom
  }

  const handleMenu = () => {
    if (!isMenu) setIsMenuUp(isPopupUp())
    setIsMenu(!isMenu)
  }

  const handlePicker = () => {
    if (!isPicker) setIsPickerUp(isPopupUp())
    setIsPicker(!isPicker)
  }

  const handleModal = () => setIsModal(!isModal)

  const handleEditStart = () => {
    setEditText(message.text)
    setIsEdit(true)
  }

  const handleEditSubmit = () => {
    if (isEmptyHtml(editText)) return
    onEdit?.(message.ulid, editText)
    setIsEdit(false)
    setIsEdited(true)
  }

  const handleEditCancel = () => setIsEdit(false)

  const handleDelete = () => {
    setIsModal(false)
    setIsDeleting(true)
  }

  const handleAnimationEnd = async (e: AnimationEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return
    if (isEdited) setIsEdited(false)
    if (!isDeleting) return
    await onDelete?.(message.ulid)
    setIsDeleting(false)
  }

  const handleReaction = (emoji: ReactionEmoji) => {
    onReaction?.(message.ulid, emoji)
    setIsPicker(false)
  }

  const handleSheet = () => setIsSheet(!isSheet)

  const handlePressStart = () => {
    if (isEdit) return
    pressRef.current = window.setTimeout(() => {
      isPressRef.current = true
      setIsSheet(true)
    }, LONG_PRESS_MS)
  }

  const handlePressCancel = () => window.clearTimeout(pressRef.current)

  const handlePressEnd = (e: TouchEvent<HTMLDivElement>) => {
    window.clearTimeout(pressRef.current)
    if (!isPressRef.current) return
    isPressRef.current = false
    e.preventDefault()
  }

  const handleSheetReaction = (emoji: ReactionEmoji) => {
    handleReaction(emoji)
    setIsSheet(false)
  }

  const handleCopyLink = () => {
    navigator.clipboard.writeText(router.buildUrl(linkPath))
  }

  const actionItems = [
    { icon: <IconCopy size="16" />, label: t('action.copyLink'), onClick: handleCopyLink },
    ...(isOwner && !isDisabled
      ? [
          { icon: <IconEdit size="16" />, label: t('action.edit'), onClick: handleEditStart },
          { icon: <IconTrash size="16" />, label: t('action.delete'), onClick: handleModal, danger: true },
        ]
      : []),
  ]

  const sheetItems = onThread ? [{ icon: <IconChat size="16" />, label: t('message.threadReply'), onClick: () => onThread(message) }, ...actionItems] : actionItems

  return (
    <div
      id={messageElementId(message.ulid)}
      className={cx(style.message_item, isFocus && style.focus, isTop && style.top, isEdited && style.edited, isDeleting && style.deleting)}
      onAnimationEnd={handleAnimationEnd}
      onTouchStart={handlePressStart}
      onTouchMove={handlePressCancel}
      onTouchEnd={handlePressEnd}
    >
      <AvatarLink src={message.author.avatar} ulid={message.author.ulid} title={message.author.nickname} />
      <div className={style.message_content}>
        <div className={style.message_meta}>
          <p>{message.author.nickname}</p>
          <time>{formatTime(message.createdAt)}</time>
        </div>
        {isEdit ? (
          <div className={style.message_edit}>
            <ChatEditor value={editText} mentionUsers={mentionUsers} onChange={setEditText} onCancel={handleEditCancel} onSave={handleEditSubmit} onPollCreate={onPollCreate} />
          </div>
        ) : (
          messageText(text).trim().length > 0 && <div className={style.message_text} onClick={handleLinkClick} dangerouslySetInnerHTML={{ __html: sanitizeHtml(markSelfMentions(text, user.ulid)) }} />
        )}
        {!isEdit && message.poll && (
          <MessagePoll
            poll={message.poll}
            isOwner={user.ulid === message.author.ulid}
            isDisabled={isDisabled}
            onVote={onVote && ((optionUlids) => onVote(message.ulid, optionUlids))}
            onClose={onPollClose && (() => onPollClose(message.ulid))}
          />
        )}
        {!isEdit && (links.length > 0 || mediaLinks.length > 0 || externalLinks.length > 0) && (
          <div className={style.message_links}>
            {links.map((l) => (
              <MessageLink key={l.href} href={l.href} link={l.link} />
            ))}
            {mediaLinks.map((item) => (
              <MediaLink key={item.href} item={item} />
            ))}
            {externalLinks.map((item) => (
              <ExternalLink key={item.href} item={item} />
            ))}
          </div>
        )}
        {!isEdit && message.reactions.length > 0 && (
          <div className={style.message_reaction_row}>
            {message.reactions.map((r) => (
              <button key={r.emoji} type="button" className={cx(style.message_reaction, r.isReacted && style.active)} disabled={isDisabled} onClick={() => handleReaction(r.emoji)}>
                <span className={style.message_reaction_emoji}>{reactionEmojiMap[r.emoji]}</span>
                <span>{r.reactionCount}</span>
              </button>
            ))}
          </div>
        )}
        {onThread && !isEdit && message.replyCount > 0 && (
          <button type="button" className={style.message_thread} onClick={() => onThread(message)}>
            <span className={style.message_thread_label}>{t('message.thread')}</span>
            <span className={style.message_thread_avatars}>
              {message.replyAuthors.slice(0, REPLY_AUTHOR_MAX).map((a) => (
                <Avatar key={a.ulid} src={a.avatar} title={a.nickname} size="20" className={style.message_thread_avatar} />
              ))}
            </span>
            <span className={style.message_thread_count}>{t('message.replyCount', { count: message.replyCount })}</span>
          </button>
        )}
      </div>
      {!isEdit && (
        <div ref={actionRef} className={cx(style.message_action, (isMenu || isPicker) && style.visible)}>
          {onThread && (
            <button type="button" className={style.message_action_button} title={t('message.thread')} onClick={() => onThread(message)}>
              <IconChat size="16" />
            </button>
          )}
          {onReaction && !isDisabled && (
            <button ref={pickerTriggerRef} type="button" className={style.message_action_button} title={t('message.addReaction')} onClick={handlePicker}>
              <IconSmile size="16" />
            </button>
          )}
          <ActionButton open={isMenu} onMenu={handleMenu} listClassName={cx(style.message_menu, isMenuUp && style.up)} actionItems={actionItems} />
          {isPicker && (
            <div ref={pickerRef} className={cx(style.message_reaction_picker, isPickerUp && style.up)}>
              {Object.values(ReactionEmoji).map((emoji) => (
                <button key={emoji} type="button" onClick={() => handleReaction(emoji)}>
                  {reactionEmojiMap[emoji]}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {isSheet && <MessageSheet actionItems={sheetItems} onReaction={onReaction && !isDisabled ? handleSheetReaction : undefined} onClose={handleSheet} />}
      <DeleteModal open={isModal} title={t('modal.messageDelete.title')} content={t('modal.messageDelete.confirm')} item={message} isHtml onClose={handleModal} onAction={handleDelete} />
    </div>
  )
}
