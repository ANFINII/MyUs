import { messageLinkUlid } from 'utils/functions/media/chat'
import { mediaLinkItems, parseExternalLink } from 'utils/functions/media/common'
import ExternalLink from 'components/widgets/Link/External'
import MediaLink from 'components/widgets/Media/Link'
import MessageEmbed from './Message'

interface Props {
  href: string
  onRemove?: () => void
}

export default function LinkEmbed(props: Props): React.JSX.Element {
  const { href, onRemove } = props

  const media = mediaLinkItems(href)[0]
  if (media && media.href === href) return <MediaLink item={media} onRemove={onRemove} />

  const ulid = messageLinkUlid(href)
  if (ulid) return <MessageEmbed href={href} ulid={ulid} onRemove={onRemove} />

  const external = parseExternalLink(href)
  if (external) return <ExternalLink item={external} onRemove={onRemove} />

  return <a href={href}>{href}</a>
}
