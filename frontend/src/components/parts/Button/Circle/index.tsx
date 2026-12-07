import cx from 'utils/functions/cx'
import style from './Circle.module.scss'

type ButtonBackground = 'white' | 'gray' | 'dark' | 'image'

interface Props {
  title: string
  icon: React.ReactNode
  background?: ButtonBackground
  className?: string
  onClick: () => void
}

export default function ButtonCircle(props: Props): React.JSX.Element {
  const { title, icon, background = 'image', className, onClick } = props

  return (
    <button type="button" aria-label={title} title={title} className={cx(style.circle, style[background], className)} onClick={onClick}>
      {icon}
    </button>
  )
}
