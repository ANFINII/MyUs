import { useQuery } from '@tanstack/react-query'
import { messageLinksQuery } from 'lib/query/options'
import MessageLink from 'components/widgets/Message/MessageLink'

interface Props {
  href: string
  ulid: string
  onRemove?: () => void
}

export default function MessageEmbed(props: Props): React.JSX.Element {
  const { href, ulid, onRemove } = props

  const { data } = useQuery(messageLinksQuery([ulid]))

  const link = data?.find((l) => l.ulid === ulid)
  if (!link) return <a href={href}>{href}</a>

  return <MessageLink href={href} link={link} onRemove={onRemove} />
}
