import cx from 'utils/functions/cx'
import style from './Circle.module.scss'

interface Props {
  title: string
  icon: React.ReactNode
  background?: 'white' | 'gray' | 'row_gray' | 'dark' | 'image'
  className?: string
  isPressed?: boolean
  onClick: () => void
}

export default function ButtonCircle(props: Props): React.JSX.Element {
  const { title, icon, background = 'image', className, isPressed, onClick } = props

  return (
    <button type="button" aria-label={title} title={title} aria-pressed={isPressed} className={cx(style.circle, style[background], className)} onClick={onClick}>
      {icon}
    </button>
  )
}
