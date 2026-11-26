import { toDate } from 'utils/functions/datetime'
import { useDatetime } from 'components/hooks/useDatetime'
import Divide from 'components/parts/Divide'

interface Props {
  createdAt: Date
  prevCreatedAt?: Date
}

export default function DateDivider(props: Props): React.JSX.Element {
  const { createdAt, prevCreatedAt } = props

  const { formatDate } = useDatetime()

  if (prevCreatedAt === undefined) return <></>

  const currentDate = toDate(createdAt).toDateString()
  const prevDate = toDate(prevCreatedAt).toDateString()

  if (currentDate === prevDate) return <></>

  return <Divide label={formatDate(createdAt)} height="thin" marginV="mv_8" marginH="mh_12" />
}
