import cx from 'utils/functions/cx'
import style from './Label.module.scss'

interface Props {
  label: string
  color?: 'orange' | 'green'
  className?: string
}

export default function AdvertiseLabel(props: Props): React.JSX.Element {
  const { label, color, className } = props

  return <span className={cx(style.label, color && style[color], className)}>{label}</span>
}
