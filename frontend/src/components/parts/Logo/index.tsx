import { toDate } from 'utils/functions/datetime'
import standardBlackSrc from './myus-logo-black-bg.svg'
import midnightBlackSrc from './myus-logo-midnight-black-bg.svg'
import midnightSrc from './myus-logo-midnight.svg'
import standardSrc from './myus-logo.svg'

const MIDNIGHT_END_HOUR = 6

interface Props {
  isWhiteBg?: boolean
  className?: string
}

export default function Logo(props: Props): React.JSX.Element {
  const { isWhiteBg = false, className } = props

  const isMidnight = toDate().getHours() < MIDNIGHT_END_HOUR
  const standard = isWhiteBg ? standardBlackSrc : standardSrc
  const midnight = isWhiteBg ? midnightBlackSrc : midnightSrc
  const src = isMidnight ? midnight : standard

  return <img src={src} alt="MyUs" className={className} />
}
