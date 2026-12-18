import { MouseEvent } from 'react'
import cx from 'utils/functions/cx'
import IconArrow from 'components/parts/Icon/Arrow'
import style from './Move.module.scss'

type Size = 's' | 'm' | 'l'

const ICON_SIZE: Record<Size, string> = { s: '12', m: '14', l: '16' }

interface Props {
  title?: string
  type: 'up' | 'down'
  size?: Size
  background?: 'white' | 'gray' | 'blue'
  disabled?: boolean
  className?: string
  onClick: (e: MouseEvent<HTMLButtonElement>) => void
}

export default function ButtonMove(props: Props): React.JSX.Element {
  const { title, type, size = 'm', background = 'white', disabled = false, className, onClick } = props

  return (
    <button type="button" aria-label={title} title={title} disabled={disabled} className={cx(style.move, style[size], style[background], className)} onClick={onClick}>
      <IconArrow size={ICON_SIZE[size]} type={type} />
    </button>
  )
}
