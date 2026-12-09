import cx from 'utils/functions/cx'
import style from './Name.module.scss'

interface Props {
  className?: string
  children: React.ReactNode
}

export default function CardName(props: Props): React.JSX.Element {
  const { className, children } = props

  return <div className={cx(style.name, className)}>{children}</div>
}
