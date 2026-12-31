import { UserpageTab } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import Avatar from 'components/parts/Avatar'
import Link from 'components/parts/Link'
import style from './AvatarLink.module.scss'

interface Props {
  size?: 's' | 'm' | 'l'
  src: string
  ulid: string
  channelUlid?: string
  title: string
  tab?: UserpageTab
  className?: string
}

export default function AvatarLink(props: Props): React.JSX.Element {
  const { size = 'm', src, ulid, channelUlid, title, tab, className } = props

  const sizeValue = size === 's' ? '36' : size === 'm' ? '40' : '48'

  const query = channelUlid ? `?channel=${channelUlid}` : tab ? `?tab=${tab}` : ''

  return (
    <Link href={`/userpage/${ulid}${query}`} className={className}>
      <Avatar src={src} title={title} size={sizeValue} color="grey" className={cx(style.avatar, style[size])} />
    </Link>
  )
}
