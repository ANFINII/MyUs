import cx from 'utils/functions/cx'
import style from './Badge.module.scss'

interface Props {
  label: string
  color: 'gray' | 'dark' | 'blue' | 'green' | 'yellow' | 'orange' | 'red' | 'purple'
  title?: string
  icon?: React.ReactNode
  className?: string
  onClick?: () => void
}

export default function Badge(props: Props): React.JSX.Element {
  const { label, color, title, icon, className, onClick } = props

  return (
    <span className={cx(style.badge, style[color], onClick && style.click, className)} title={title} onClick={onClick}>
      {icon}
      {label}
    </span>
  )
}
