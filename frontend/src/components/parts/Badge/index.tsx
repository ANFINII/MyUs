import cx from 'utils/functions/cx'
import style from './Badge.module.scss'

interface Props {
  type: 'success' | 'warning' | 'error'
  children: React.ReactNode
}

export default function Badge(props: Props): React.JSX.Element {
  const { type, children } = props

  return <span className={cx(style.badge, style[type])}>{children}</span>
}
