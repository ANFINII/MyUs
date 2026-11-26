import { toDate } from 'utils/functions/datetime'
import midnightSrc from './myus-logo-midnight.svg'
import standardSrc from './myus-logo.svg'

const MIDNIGHT_END_HOUR = 6

interface Props {
  className?: string
}

export default function Logo(props: Props): React.JSX.Element {
  const { className } = props

  const src = toDate().getHours() < MIDNIGHT_END_HOUR ? midnightSrc : standardSrc

  return <img src={src} alt="MyUs" className={className} />
}
