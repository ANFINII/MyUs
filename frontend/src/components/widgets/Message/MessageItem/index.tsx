import { useMemo, useRef, useState, MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { getLocale } from 'lib/i18n'
import { messageLinksQuery } from 'lib/query/options'
import { Message, MessageReply } from 'types/internal/message'
import { ReactionEmoji } from 'utils/constants/enum'
import { reactionEmojiMap } from 'utils/constants/map'
import cx from 'utils/functions/cx'
import { bottomSpace, messageElementId, messageLinkHrefs, messageLinkUlid } from 'utils/functions/media/chat'
import { sanitizeHtml } from 'utils/functions/sanitize'
import { useClickOutside } from 'components/hooks/useClickOutside'
import { useDatetime } from 'components/hooks/useDatetime'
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
import MessageDeleteModal from 'components/widgets/Modal/MessageDelete'
import style from './MessageItem.module.scss'
import ChatEditor from '../ChatEditor'
import MessageLink from '../MessageLink'

const REPLY_AUTHOR_MAX = 3
const POPUP_HEIGHT = 120

interface Props {
  message: Message | MessageReply
  isFocus?: boolean
  isDisabled?: boolean
  onThread?: (message: Message) => void
  onEdit?: (ulid: string, text: string) => void
  onDelete?: (ulid: string) => void
  onReaction?: (ulid: string, emoji: ReactionEmoji) => void
}

export default function MessageItem(props: Props): React.JSX.Element {
  const { message, isFocus = false, isDisabled = false, onThread, onEdit, onDelete, onReaction } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { formatTime } = useDatetime()
  const actionRef = useRef<HTMLDivElement>(null)
  const pickerRef = useRef<HTMLDivElement>(null)
  const pickerTriggerRef = useRef<HTMLButtonElement>(null)
  const [isMenu, setIsMenu] = useState<boolean>(false)
  const [isMenuUp, setIsMenuUp] = useState<boolean>(false)
  const [isPicker, setIsPicker] = useState<boolean>(false)
  const [isPickerUp, setIsPickerUp] = useState<boolean>(false)
  const [isEdit, setIsEdit] = useState<boolean>(false)
  const [isModal, setIsModal] = useState<boolean>(false)
  const [editText, setEditText] = useState<string>(message.text)
  const linkHrefs = useMemo(() => messageLinkHrefs(message.text), [message.text])
  const linkQuery = useQuery(messageLinksQuery(linkHrefs.map(messageLinkUlid)))

  useClickOutside({ actionRef: pickerRef, triggerRef: pickerTriggerRef, isActive: isPicker, onClick: () => setIsPicker(false) })

  const chatUlid = String(router.query.ulid ?? '')
  const linkPath = 'parentUlid' in message ? `/media/chat/${chatUlid}/thread/${message.parentUlid}/${message.ulid}` : `/media/chat/${chatUlid}/message/${message.ulid}`
  const isOwner = message.author.ulid === user.ulid
  const links = linkHrefs.flatMap((href) => {
    const link = linkQuery.data?.find((l) => l.ulid === messageLinkUlid(href))
    return link ? [{ href, link }] : []
  })

  const isPopupUp = (): boolean => !!actionRef.current && bottomSpace(actionRef.current) < POPUP_HEIGHT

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
    if (editText.replace(/<[^>]*>/g, '').trim().length === 0) return
    onEdit?.(message.ulid, editText)
    setIsEdit(false)
  }

  const handleEditCancel = () => setIsEdit(false)

  const handleDelete = () => {
    onDelete?.(message.ulid)
    setIsModal(false)
  }

  const handleReaction = (emoji: ReactionEmoji) => {
    onReaction?.(message.ulid, emoji)
    setIsPicker(false)
  }

  const handleLinkClick = (e: MouseEvent<HTMLDivElement>) => {
    const link = e.target instanceof Element ? e.target.closest('a') : null
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return
    const url = new URL(link.href)
    if (url.origin !== window.location.origin) return
    e.preventDefault()
    const locale = getLocale(url.pathname)
    const pathname = locale ? url.pathname.slice(locale.length + 1) || '/' : url.pathname
    router.push(`${pathname}${url.search}`)
  }

  const handleCopyLink = () => {
    navigator.clipboard.writeText(router.buildUrl(linkPath))
  }

  const actionItems = [
    { icon: <IconCopy size="16" />, label: t('action.copyUrl'), onClick: handleCopyLink },
    ...(isOwner && !isDisabled
      ? [
          { icon: <IconEdit size="16" />, label: t('action.edit'), onClick: handleEditStart },
          { icon: <IconTrash size="16" />, label: t('action.delete'), onClick: handleModal, danger: true },
        ]
      : []),
  ]

  return (
    <div id={messageElementId(message.ulid)} className={cx(style.message_item, isFocus && style.focus)}>
      <AvatarLink src={message.author.avatar} ulid={message.author.ulid} title={message.author.nickname} />
      <div className={style.message_content}>
        <div className={style.message_meta}>
          <p>{message.author.nickname}</p>
          <time>{formatTime(message.createdAt)}</time>
        </div>
        {isEdit ? (
          <div className={style.message_edit}>
            <ChatEditor value={editText} onChange={setEditText} onCancel={handleEditCancel} onSave={handleEditSubmit} />
          </div>
        ) : (
          <div className={style.message_text} onClick={handleLinkClick} dangerouslySetInnerHTML={{ __html: sanitizeHtml(message.text) }} />
        )}
        {!isEdit && links.length > 0 && (
          <div onClick={handleLinkClick}>
            {links.map((l) => (
              <MessageLink key={l.href} href={l.href} link={l.link} />
            ))}
          </div>
        )}
        {!isEdit && message.reactions.length > 0 && (
          <div className={style.message_reaction_row}>
            {message.reactions.map((r) => (
              <button key={r.emoji} type="button" className={cx(style.message_reaction, r.isReacted && style.active)} disabled={isDisabled} onClick={() => handleReaction(r.emoji)}>
                <span>{reactionEmojiMap[r.emoji]}</span>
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
      <div ref={actionRef} className={cx(style.message_action, (isMenu || isPicker) && style.visible)}>
        {onThread && !isEdit && (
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
      <MessageDeleteModal open={isModal} onClose={handleModal} onAction={handleDelete} message={message} />
    </div>
  )
}
