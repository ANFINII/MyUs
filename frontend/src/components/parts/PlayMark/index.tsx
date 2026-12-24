import cx from 'utils/functions/cx'
import style from './PlayMark.module.scss'

interface Props {
  className?: string
}

export default function PlayMark(props: Props): React.JSX.Element {
  const { className } = props

  return <span className={cx(style.play, className)} />
}
