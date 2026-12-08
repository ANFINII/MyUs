import { MouseEvent } from 'react'
import cx from 'utils/functions/cx'
import IconCross, { Weight } from 'components/parts/Icon/Cross'
import style from './Close.module.scss'

type Size = 's' | 'm' | 'l' | 'xl'
type Background = 'white' | 'gray' | 'row_gray' | 'row_blue' | 'dark' | 'dark_gray' | 'image'

const ICON_SIZE: Record<Size, string> = { s: '10', m: '12', l: '16', xl: '24' }
const ICON_WEIGHT: Record<Size, Weight> = { s: 'bold', m: 'bold', l: 'normal', xl: 'normal' }

interface Props {
  title?: string
  size?: Size
  background?: Background
  className?: string
  onClick: (e: MouseEvent<HTMLButtonElement>) => void
}

export default function ButtonClose(props: Props): React.JSX.Element {
  const { title, size = 'm', background = 'white', className, onClick } = props

  return (
    <button type="button" aria-label={title} title={title} className={cx(style.close, style[size], style[background], className)} onClick={onClick}>
      <IconCross size={ICON_SIZE[size]} weight={ICON_WEIGHT[size]} />
    </button>
  )
}
