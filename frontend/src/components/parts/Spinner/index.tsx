import cx from 'utils/functions/cx'
import style from './Spinner.module.scss'

interface Props {
  color?: 'white' | 'gray' | 'blue'
  size?: 's' | 'm' | 'l'
  className?: string
}

export default function Spinner(props: Props): React.JSX.Element {
  const { color = 'white', size = 'm', className } = props

  return <span className={cx(style.spinner, style[color], style[size], className)} />
}
