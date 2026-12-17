import cx from 'utils/functions/cx'
import style from './Label.module.scss'

interface Props {
  label: string
  icon?: React.ReactNode
  color: 'gray' | 'orange' | 'yellow' | 'green' | 'dark'
  className?: string
}

export default function Label(props: Props): React.JSX.Element {
  const { label, icon, color, className } = props

  return (
    <span className={cx(style.label, style[color], className)}>
      {icon}
      {label}
    </span>
  )
}
