import cx from 'utils/functions/cx'
import style from './Label.module.scss'

interface Props {
  label: string
  className?: string
}

export default function AdvertiseLabel(props: Props): React.JSX.Element {
  const { label, className } = props

  return <span className={cx(style.label, className)}>{label}</span>
}
