import cx from 'utils/functions/cx'
import style from './More.module.scss'

interface Props {
  name: string
  className?: string
  onClick: () => void
}

export default function ButtonMore(props: Props): React.JSX.Element {
  const { name, className, onClick } = props

  return (
    <button type="button" className={cx(style.more, className)} onClick={onClick}>
      {name}
    </button>
  )
}
