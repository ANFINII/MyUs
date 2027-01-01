import { messageLinkUlid } from 'utils/functions/media/chat'
import { mediaLinkItems, parseExternalLink, parsePageLink } from 'utils/functions/media/common'
import { linkKind } from 'utils/functions/media/link'
import ExternalLink from 'components/widgets/Link/External'
import MediaLink from 'components/widgets/Media/Link'
import PageLink from 'components/widgets/Media/Link/Page'
import MessageEmbed from './Message'

interface Props {
  href: string
  isLarge?: boolean
  onRemove?: () => void
}

export default function LinkEmbed(props: Props): React.JSX.Element {
  const { href, isLarge, onRemove } = props

  const kind = linkKind(href)
  const media = mediaLinkItems(href)[0]
  const page = parsePageLink(href)
  const external = parseExternalLink(href)

  if (kind === 'media' && media) return <MediaLink item={media} isLarge={isLarge} onRemove={onRemove} />
  if (kind === 'message') return <MessageEmbed href={href} ulid={messageLinkUlid(href)} onRemove={onRemove} />
  if (kind === 'page' && page) return <PageLink item={page} onRemove={onRemove} />
  if (kind === 'external' && external) return <ExternalLink item={external} onRemove={onRemove} />

  return <a href={href}>{href}</a>
}
