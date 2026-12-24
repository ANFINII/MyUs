import cx from 'utils/functions/cx'
import style from './Button.module.scss'

interface Props {
  title?: string
  isOpen?: boolean
  isActive?: boolean
  isPressed?: boolean
  className?: string
  children: React.ReactNode
  onClick: () => void
}

export default function MiniPlayerButton(props: Props): React.JSX.Element {
  const { title, isOpen = false, isActive = false, isPressed, className, children, onClick } = props

  return (
    <button type="button" title={title} aria-pressed={isPressed} className={cx(style.button, isOpen && style.open, isActive && style.active, className)} onClick={onClick}>
      {children}
    </button>
  )
}
