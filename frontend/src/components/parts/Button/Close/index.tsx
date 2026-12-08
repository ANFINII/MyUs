import { MouseEvent } from 'react'
import cx from 'utils/functions/cx'
import IconCross from 'components/parts/Icon/Cross'
import style from './Close.module.scss'

type Size = 's' | 'm' | 'l' | 'xl'
type Weight = 'thin' | 'regular'
type Background = 'white' | 'gray' | 'row_gray' | 'row_blue' | 'dark' | 'image'

const ICON_SIZE: Record<Size, string> = { s: '10', m: '12', l: '14', xl: '24' }

interface Props {
  title?: string
  size?: Size
  weight?: Weight
  background?: Background
  className?: string
  onClick: (e: MouseEvent<HTMLButtonElement>) => void
}

export default function ButtonClose(props: Props): React.JSX.Element {
  const { title, size = 'm', weight = 'regular', background = 'white', className, onClick } = props

  return (
    <button type="button" aria-label={title} title={title} className={cx(style.close, style[size], style[weight], style[background], className)} onClick={onClick}>
      <IconCross size={ICON_SIZE[size]} />
    </button>
  )
}
