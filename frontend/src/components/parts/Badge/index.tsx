import cx from 'utils/functions/cx'
import style from './Badge.module.scss'

interface Props {
  label: string
  color: 'gray' | 'blue' | 'yellow' | 'success' | 'warning' | 'error'
  icon?: React.ReactNode
  className?: string
}

export default function Badge(props: Props): React.JSX.Element {
  const { label, color, icon, className } = props

  return (
    <span className={cx(style.label, style[color], className)}>
      {icon}
      {label}
    </span>
  )
}
