import { MouseEvent } from 'react'
import cx from 'utils/functions/cx'
import style from './Resizer.module.scss'

interface Props {
  position: 'left' | 'right'
  onResize: (e: MouseEvent) => void
}

export default function Resizer(props: Props): React.JSX.Element {
  const { position, onResize } = props

  return <div className={cx(style.resizer, style[position])} onMouseDown={onResize} />
}
