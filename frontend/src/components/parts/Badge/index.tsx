import cx from 'utils/functions/cx'
import style from './Badge.module.scss'

interface Props {
  label: string
  color: 'gray' | 'dark' | 'image' | 'blue' | 'green' | 'yellow' | 'orange' | 'red' | 'purple'
  size?: 's' | 'm'
  weight?: 'normal' | 'bold'
  title?: string
  icon?: React.ReactNode
  className?: string
  onClick?: () => void
}

export default function Badge(props: Props): React.JSX.Element {
  const { label, color, size = 'm', weight = 'normal', title, icon, className, onClick } = props

  return (
    <span className={cx(style.badge, style[color], size === 's' && style.s, weight === 'bold' && style.bold, onClick && style.click, className)} title={title} onClick={onClick}>
      {icon}
      {label}
    </span>
  )
}
