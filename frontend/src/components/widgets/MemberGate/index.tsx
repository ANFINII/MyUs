import cx from 'utils/functions/cx'
import { isMemberLocked } from 'utils/functions/media/common'
import PaywallMembership from 'components/widgets/Paywall/Membership'
import style from './MemberGate.module.scss'

interface Props {
  media: { isLimited: boolean; channel: { ulid: string; name: string }; mediaUser: { isMember: boolean } }
  isFull?: boolean
  className?: string
  children: React.ReactNode
}

export default function MemberGate(props: Props): React.JSX.Element {
  const { media, isFull = false, className, children } = props

  if (!isMemberLocked(media)) return <>{children}</>

  return (
    <div className={cx(style.gate, isFull && style.full, className)}>
      <div className={style.body} inert>
        {children}
      </div>
      <div className={style.cover}>
        <PaywallMembership channelUlid={media.channel.ulid} channelName={media.channel.name} className={style.card} />
      </div>
    </div>
  )
}
