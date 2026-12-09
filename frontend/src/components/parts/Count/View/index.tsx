import { formatCount } from 'utils/functions/media/common'
import IconCaret from 'components/parts/Icon/Caret'
import style from './View.module.scss'

interface Props {
  viewCount?: number
}

export default function CountView(props: Props): React.JSX.Element {
  const { viewCount } = props

  return (
    <div className={style.count}>
      <div className={style.icon}>
        <IconCaret size="16" weight="bold" />
      </div>
      <span>{viewCount === undefined ? '' : formatCount(viewCount)}</span>
    </div>
  )
}
