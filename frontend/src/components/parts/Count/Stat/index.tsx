import cx from 'utils/functions/cx'
import { formatCount } from 'utils/functions/media/common'
import IconCaret from 'components/parts/Icon/Caret'
import IconHeart from 'components/parts/Icon/Heart'
import style from './Stat.module.scss'

interface Props {
  type: 'view' | 'like'
  count: number
}

export default function CountStat(props: Props): React.JSX.Element {
  const { type, count } = props

  return (
    <span className={cx(style.stat, style[type])}>
      {type === 'view' ? <IconCaret size="14" weight="bold" /> : <IconHeart size="14" type="off" weight="bold" />}
      {formatCount(count)}
    </span>
  )
}
