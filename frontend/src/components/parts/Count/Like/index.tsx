import { formatCount } from 'utils/functions/media/common'
import IconHeart from 'components/parts/Icon/Heart'
import style from './Like.module.scss'

interface Props {
  isLike: boolean
  disable?: boolean
  size?: string
  count: number
  onClick: () => void
}

export default function CountLike(props: Props): React.JSX.Element {
  const { isLike, disable, size = '16', count, onClick } = props

  return (
    <div className={style.count}>
      {disable ? (
        <div>
          <IconHeart size={size} type="off" className={style.off} />
        </div>
      ) : (
        <div className={style.icon} onClick={onClick}>
          <IconHeart size={size} type={isLike ? 'on' : 'off'} className={isLike ? style.on : style.off} />
        </div>
      )}
      <span>{formatCount(count)}</span>
    </div>
  )
}
