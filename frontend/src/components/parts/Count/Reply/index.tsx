import cx from 'utils/functions/cx'
import { formatCount } from 'utils/functions/media/common'
import IconQuip from 'components/parts/Icon/Quip'
import style from './Reply.module.scss'

interface Props {
  disable?: boolean
  size?: string
  count: number
  title?: string
  onClick?: () => void
}

export default function CountReply(props: Props): React.JSX.Element {
  const { disable, size = '16', count, title, onClick } = props

  return (
    <div className={style.count}>
      <button type="button" title={title} disabled={disable} className={cx(style.button)} onClick={onClick}>
        <IconQuip size={size} />
      </button>
      <span>{formatCount(count)}</span>
    </div>
  )
}
