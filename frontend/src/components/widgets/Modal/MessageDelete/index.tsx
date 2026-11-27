import { useTranslation } from 'react-i18next'
import { Author } from 'types/internal/user'
import { messageText, removeMessageLinks } from 'utils/functions/media/chat'
import { sanitizeHtml } from 'utils/functions/sanitize'
import { useDatetime } from 'components/hooks/useDatetime'
import { useMessageLinks } from 'components/hooks/useMessageLinks'
import Avatar from 'components/parts/Avatar'
import Modal from 'components/parts/Modal'
import HStack from 'components/parts/Stack/Horizontal'
import MessageLink from 'components/widgets/Message/MessageLink'
import style from './MessageDelete.module.scss'

interface Props {
  open: boolean
  onClose: () => void
  onAction: () => void
  message: {
    author: Author
    createdAt: Date
    text: string
  }
}

export default function MessageDeleteModal(props: Props): React.JSX.Element {
  const { open, onClose, onAction, message } = props
  const { author, createdAt, text } = message

  const { t } = useTranslation()
  const { formatDatetime } = useDatetime()
  const { links, handleLinkClick } = useMessageLinks(text)

  const messageHtml = removeMessageLinks(text, links.map((l) => l.href))

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('modal.messageDelete.title')}
      actions={[
        { name: t('action.delete'), color: 'red', onClick: onAction },
        { name: t('action.cancel'), color: 'white', onClick: onClose },
      ]}
    >
      <div className="mb_8">{t('modal.messageDelete.confirm')}</div>
      <HStack gap="4" className={style.message}>
        <Avatar src={author.avatar} title={author.nickname} size="40" color="grey" />
        <div className={style.content}>
          <div className={style.message_info}>
            <span className="mr_4">{author.nickname}</span>
            <time>{formatDatetime(createdAt)}</time>
          </div>
          {messageText(messageHtml).trim().length > 0 && <div className={style.text} onClick={handleLinkClick} dangerouslySetInnerHTML={{ __html: sanitizeHtml(messageHtml) }} />}
          {links.length > 0 && (
            <div onClick={handleLinkClick}>
              {links.map((l) => (
                <MessageLink key={l.href} href={l.href} link={l.link} />
              ))}
            </div>
          )}
        </div>
      </HStack>
    </Modal>
  )
}
