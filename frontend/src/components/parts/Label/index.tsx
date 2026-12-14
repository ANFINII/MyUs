import cx from 'utils/functions/cx'
import style from './Label.module.scss'

interface Props {
  label: string
  color: 'gray' | 'orange' | 'yellow' | 'green' | 'dark'
  className?: string
}

export default function Label(props: Props): React.JSX.Element {
  const { label, color, className } = props

  return <span className={cx(style.label, style[color], className)}>{label}</span>
}
