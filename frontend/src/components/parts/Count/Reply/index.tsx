import { formatCount } from 'utils/functions/media/common'
import IconChat from 'components/parts/Icon/Chat'
import style from './Reply.module.scss'

interface Props {
  size?: string
  count: number
  title?: string
  onClick: () => void
}

export default function CountReply(props: Props): React.JSX.Element {
  const { size = '16', count, title, onClick } = props

  return (
    <div className={style.count}>
      <button type="button" title={title} className={style.button} onClick={onClick}>
        <IconChat size={size} />
      </button>
      <span>{formatCount(count)}</span>
    </div>
  )
}
