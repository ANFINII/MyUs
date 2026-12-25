import cx from 'utils/functions/cx'
import style from './Tabs.module.scss'

interface TabItem<T extends string> {
  key: T
  label: string
  icon?: React.ReactNode
}

interface Props<T extends string> {
  items: TabItem<T>[]
  selected?: T
  type?: 'line' | 'pill'
  size?: 'xs' | 's' | 'm' | 'l'
  isDark?: boolean
  className?: string
  onSelect: (key: T) => void
}

export default function Tabs<T extends string>(props: Props<T>): React.JSX.Element {
  const { items, selected, type = 'line', size = 'm', isDark = false, className, onSelect } = props

  const isIcon = items.some((item) => item.icon)

  return (
    <div className={cx(style.tabs, isIcon && style.icon, type === 'pill' && style.pill, style[size], isDark && style.dark, className)}>
      {items.map((item) => (
        <a key={item.key} title={item.label} aria-label={item.label} className={cx(selected === item.key && style.active)} onClick={() => onSelect(item.key)}>
          {item.icon ?? item.label}
        </a>
      ))}
    </div>
  )
}
