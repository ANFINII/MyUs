import { formatCount } from 'utils/functions/media/common'
import IconCaret from 'components/parts/Icon/Caret'
import style from './View.module.scss'

interface Props {
  size?: string
  viewCount?: number
}

export default function CountView(props: Props): React.JSX.Element {
  const { size = '16', viewCount } = props

  return (
    <div className={style.count}>
      <div className={style.icon}>
        <IconCaret size={size} weight="bold" />
      </div>
      <span>{viewCount === undefined ? '' : formatCount(viewCount)}</span>
    </div>
  )
}
