import { useQuery } from '@tanstack/react-query'
import { messageLinksQuery } from 'lib/query/options'
import MessageLink from 'components/widgets/Message/MessageLink'

interface Props {
  href: string
  ulid: string
  isFull?: boolean
  onRemove?: () => void
}

export default function MessageEmbed(props: Props): React.JSX.Element {
  const { href, ulid, isFull, onRemove } = props

  const { data } = useQuery(messageLinksQuery([ulid]))

  const link = data?.find((l) => l.ulid === ulid)
  if (!link) return <a href={href}>{href}</a>

  return <MessageLink href={href} link={link} isFull={isFull} onRemove={onRemove} />
}
