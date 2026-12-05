import { useTranslation } from 'react-i18next'
import { MessageLinkOut as MessageLinkType } from 'api/schema/media/interaction/message'
import { messageFirstLine } from 'utils/functions/media/chat'
import Avatar from 'components/parts/Avatar'
import IconChat from 'components/parts/Icon/Chat'
import style from './MessageLink.module.scss'

interface Props {
  href: string
  link: MessageLinkType
}

export default function MessageLink(props: Props): React.JSX.Element {
  const { href, link } = props

  const { t } = useTranslation()

  return (
    <a href={href} className={style.message_link}>
      <span className={style.meta}>
        <Avatar src={link.author.avatar} title={link.author.nickname} size="20" />
        <span className={style.name}>{link.author.nickname}</span>
        <span className={style.chat}>
          <IconChat size="12" />
          <span>{link.chatTitle}</span>
        </span>
      </span>
      <span className={style.text}>{link.isJoinable ? messageFirstLine(link.text) : t('message.linkNotJoined')}</span>
    </a>
  )
}
