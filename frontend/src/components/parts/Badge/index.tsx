import cx from 'utils/functions/cx'
import style from './Badge.module.scss'

interface Props {
  label: string
  color: 'gray' | 'dark' | 'blue' | 'green' | 'yellow' | 'orange' | 'red'
  icon?: React.ReactNode
  className?: string
}

export default function Badge(props: Props): React.JSX.Element {
  const { label, color, icon, className } = props

  return (
    <span className={cx(style.badge, style[color], className)}>
      {icon}
      <span className={style.label}>{label}</span>
    </span>
  )
}
