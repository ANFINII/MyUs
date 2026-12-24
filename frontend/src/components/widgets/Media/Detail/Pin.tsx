import cx from 'utils/functions/cx'
import { isMemberLocked } from 'utils/functions/media/common'
import MemberGate from 'components/widgets/MemberGate'
import style from './Pin.module.scss'

interface Props {
  media: React.ComponentProps<typeof MemberGate>['media']
  children: React.ReactNode
}

export default function MediaDetailPin(props: Props): React.JSX.Element {
  const { media, children } = props

  return <div className={cx(!isMemberLocked(media) && style.pin)}>{children}</div>
}
