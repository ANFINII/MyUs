import { useTranslation } from 'react-i18next'
import { MessageLinkOut as MessageLinkType } from 'api/schema/media/interaction/message'
import { messageFirstLine, messageLinkPath } from 'utils/functions/media/chat'
import Avatar from 'components/parts/Avatar'
import Badge from 'components/parts/Badge'
import LinkCard from 'components/widgets/Link/Card'

interface Props {
  href: string
  link: MessageLinkType
  isFull?: boolean
  onRemove?: () => void
}

export default function MessageLink(props: Props): React.JSX.Element {
  const { href, link, isFull, onRemove } = props

  const { t } = useTranslation()

  const sub = (
    <>
      <Badge label={t('message.linkLabel')} color="blue" size="s" weight="bold" />
      <Avatar src={link.author.avatar} title={link.author.nickname} size="16" />
      <span>{`${link.author.nickname} ・ ${link.chatTitle}`}</span>
    </>
  )

  return <LinkCard href={messageLinkPath(href)} title={link.isJoinable ? messageFirstLine(link.text) : t('message.linkNotJoined')} sub={sub} isMessage isDisabled={!link.isJoinable} isFull={isFull} onRemove={onRemove} />
}
