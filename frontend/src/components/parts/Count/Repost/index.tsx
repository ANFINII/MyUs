import cx from 'utils/functions/cx'
import { formatCount } from 'utils/functions/media/common'
import IconRepost from 'components/parts/Icon/Repost'
import style from './Repost.module.scss'

interface Props {
  isRepost: boolean
  disable?: boolean
  size?: string
  count: number
  title?: string
  onClick: () => void
}

export default function CountRepost(props: Props): React.JSX.Element {
  const { isRepost, disable, size = '16', count, title, onClick } = props

  return (
    <div className={style.count}>
      <button type="button" title={title} disabled={disable} className={cx(style.button, isRepost && style.on)} onClick={onClick}>
        <IconRepost size={size} weight="bold" />
      </button>
      <span className={cx(isRepost && style.on_text)}>{formatCount(count)}</span>
    </div>
  )
}
