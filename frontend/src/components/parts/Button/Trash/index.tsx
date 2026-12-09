import { MouseEvent } from 'react'
import cx from 'utils/functions/cx'
import IconTrash from 'components/parts/Icon/Trash'
import style from './Trash.module.scss'

type Size = 's' | 'm' | 'l'

const ICON_SIZE: Record<Size, string> = { s: '14', m: '16', l: '16' }

interface Props {
  title?: string
  size?: Size
  background?: 'white' | 'gray' | 'row_blue'
  className?: string
  onClick: (e: MouseEvent<HTMLButtonElement>) => void
}

export default function ButtonTrash(props: Props): React.JSX.Element {
  const { title, size = 'm', background = 'white', className, onClick } = props

  return (
    <button type="button" aria-label={title} title={title} className={cx(style.trash, style[size], style[background], className)} onClick={onClick}>
      <IconTrash size={ICON_SIZE[size]} />
    </button>
  )
}
