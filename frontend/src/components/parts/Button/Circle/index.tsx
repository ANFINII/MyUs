import cx from 'utils/functions/cx'
import style from './Circle.module.scss'

interface Props {
  title: string
  icon: React.ReactNode
  className?: string
  onClick: () => void
}

export default function ButtonCircle(props: Props): React.JSX.Element {
  const { title, icon, className, onClick } = props

  return (
    <button type="button" aria-label={title} title={title} className={cx(style.circle, className)} onClick={onClick}>
      {icon}
    </button>
  )
}
