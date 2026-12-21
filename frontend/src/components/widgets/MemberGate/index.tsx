import cx from 'utils/functions/cx'
import { isMemberLocked } from 'utils/functions/media/common'
import PaywallMembership from 'components/widgets/Paywall/Membership'
import style from './MemberGate.module.scss'

interface Props {
  media: { isLimited: boolean; channel: { ulid: string; name: string; avatar: string; owner: { ulid: string } }; mediaUser: { isMember: boolean } }
  className?: string
  children: React.ReactNode
}

export default function MemberGate(props: Props): React.JSX.Element {
  const { media, className, children } = props

  if (!isMemberLocked(media)) return <>{children}</>

  return (
    <div className={cx(style.gate, className)}>
      <div className={style.body} inert>
        {children}
      </div>
      <div className={style.cover}>
        <div className={style.center}>
          <PaywallMembership channelUlid={media.channel.ulid} channelName={media.channel.name} channelAvatar={media.channel.avatar} ownerUlid={media.channel.owner.ulid} className={style.card} />
        </div>
      </div>
    </div>
  )
}
