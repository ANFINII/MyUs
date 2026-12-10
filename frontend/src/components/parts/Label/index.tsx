import cx from 'utils/functions/cx'
import style from './Label.module.scss'

interface Props {
  label: string
  color?: 'yellow' | 'blue' | 'gray'
  icon?: React.ReactNode
  className?: string
}

export default function Label(props: Props): React.JSX.Element {
  const { label, color = 'gray', icon, className } = props

  return (
    <span className={cx(style.label, style[color], className)}>
      {icon}
      {label}
    </span>
  )
}
