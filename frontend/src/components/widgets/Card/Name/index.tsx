import cx from 'utils/functions/cx'
import style from './Name.module.scss'

interface Props {
  title?: string
  className?: string
  children: React.ReactNode
}

export default function CardName(props: Props): React.JSX.Element {
  const { title, className, children } = props

  return (
    <div title={title} className={cx(style.name, className)}>
      {children}
    </div>
  )
}
