import { useTranslation } from 'react-i18next'
import { AuthorOut } from 'api/schema/user/user'
import { messageText, removeMessageLinks } from 'utils/functions/media/chat'
import { sanitizeHtml } from 'utils/functions/sanitize'
import { useDatetime } from 'components/hooks/useDatetime'
import { useMessageLinks } from 'components/hooks/useMessageLinks'
import Avatar from 'components/parts/Avatar'
import Modal from 'components/parts/Modal'
import HStack from 'components/parts/Stack/Horizontal'
import MessageLink from 'components/widgets/Message/MessageLink'
import style from './Delete.module.scss'

interface Props {
  open: boolean
  title: string
  content: string
  item?: {
    author: AuthorOut
    createdAt: Date
    text: string
  }
  isHtml?: boolean
  actionName?: string
  loading?: boolean
  onClose: () => void
  onAction: () => void
}

export default function DeleteModal(props: Props): React.JSX.Element {
  const { open, title, content, item, isHtml = false, actionName, loading, onClose, onAction } = props

  const { t } = useTranslation()
  const { formatDatetime } = useDatetime()
  const { links, handleLinkClick } = useMessageLinks(isHtml && item ? item.text : '')

  const html = item ? removeMessageLinks(item.text, links.map((l) => l.href)) : ''

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      actions={[
        { name: actionName ?? t('action.delete'), color: 'red', loading, onClick: onAction },
        { name: t('action.cancel'), color: 'white', onClick: onClose },
      ]}
    >
      <div className={item && 'mb_8'}>{content}</div>
      {item && (
        <HStack gap="4" className={style.item}>
          <Avatar src={item.author.avatar} title={item.author.nickname} size="40" color="grey" />
          <div className={style.content}>
            <div className={style.info}>
              <span className="mr_4">{item.author.nickname}</span>
              <time>{formatDatetime(item.createdAt)}</time>
            </div>
            {!isHtml && <p className={style.text}>{item.text}</p>}
            {isHtml && messageText(html).trim().length > 0 && <div className={style.html} onClick={handleLinkClick} dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }} />}
            {links.length > 0 && (
              <div onClick={handleLinkClick}>
                {links.map((l) => (
                  <MessageLink key={l.href} href={l.href} link={l.link} />
                ))}
              </div>
            )}
          </div>
        </HStack>
      )}
    </Modal>
  )
}
