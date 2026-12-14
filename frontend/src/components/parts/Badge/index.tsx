import cx from 'utils/functions/cx'
import style from './Badge.module.scss'

interface Props {
  label: string
  color: 'gray' | 'dark' | 'blue' | 'green' | 'yellow' | 'orange' | 'red' | 'purple'
  weight?: 'normal' | 'bold'
  title?: string
  icon?: React.ReactNode
  className?: string
  onClick?: () => void
}

export default function Badge(props: Props): React.JSX.Element {
  const { label, color, weight = 'normal', title, icon, className, onClick } = props

  return (
    <span className={cx(style.badge, style[color], weight === 'bold' && style.bold, onClick && style.click, className)} title={title} onClick={onClick}>
      {icon}
      {label}
    </span>
  )
}
