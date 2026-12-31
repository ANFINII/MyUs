import cx from 'utils/functions/cx'
import { formatCount } from 'utils/functions/media/common'
import IconHeart from 'components/parts/Icon/Heart'
import style from './Like.module.scss'

interface Props {
  isLike: boolean
  disable?: boolean
  size?: string
  count: number
  isRing?: boolean
  label?: string
  onClick: () => void
}

export default function CountLike(props: Props): React.JSX.Element {
  const { isLike, disable, size = '16', count, isRing, label, onClick } = props

  return (
    <div className={style.count}>
      <button type="button" aria-label={label} disabled={disable} className={cx(style.button, isRing && style.ring, isLike && style.on)} onClick={onClick}>
        <IconHeart size={size} type={isLike ? 'on' : 'off'} weight="bold" />
        {label && <span className={style.tip}>{label}</span>}
      </button>
      <span className={cx(isLike && style.on_text)}>{formatCount(count)}</span>
    </div>
  )
}
