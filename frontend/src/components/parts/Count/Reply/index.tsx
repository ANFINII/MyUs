import cx from 'utils/functions/cx'
import { formatCount } from 'utils/functions/media/common'
import IconChat from 'components/parts/Icon/Chat'
import style from './Reply.module.scss'

interface Props {
  size?: string
  count: number
  label?: string
  disable?: boolean
  onClick: () => void
  onCount: () => void
}

export default function CountReply(props: Props): React.JSX.Element {
  const { size = '16', count, label, disable, onClick, onCount } = props

  return (
    <div className={style.count}>
      <button type="button" aria-label={label} disabled={disable} className={cx(style.button, style.ring)} onClick={onClick}>
        <IconChat size={size} />
        <span className={style.tip}>{label}</span>
      </button>
      {count > 0 ? (
        <button type="button" className={style.button} onClick={onCount}>
          {formatCount(count)}
        </button>
      ) : (
        <span>{formatCount(count)}</span>
      )}
    </div>
  )
}
