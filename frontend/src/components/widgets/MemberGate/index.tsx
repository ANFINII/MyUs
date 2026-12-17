import { MediaPath } from 'utils/constants/enum'
import { isMemberLocked } from 'utils/functions/media/common'
import PaywallMembership from 'components/widgets/Paywall/Membership'

interface Props {
  media: { mediaPath: MediaPath; isLimited: boolean; channel: { ulid: string }; mediaUser: { isMember: boolean } }
  fallback?: React.ReactNode
  className?: string
  children?: React.ReactNode
}

export default function MemberGate(props: Props): React.JSX.Element {
  const { media, fallback, className, children } = props

  if (!isMemberLocked(media)) return <>{children}</>

  const wall = <PaywallMembership mediaPath={media.mediaPath} channelUlid={media.channel.ulid} />

  return (
    <>
      {fallback}
      {className ? <div className={className}>{wall}</div> : wall}
    </>
  )
}
