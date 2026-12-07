import { MouseEvent } from 'react'
import cx from 'utils/functions/cx'
import IconCross from 'components/parts/Icon/Cross'
import style from './Close.module.scss'

type Size = 's' | 'm' | 'l' | 'xl'
type Weight = 'thin' | 'regular'
type Background = 'white' | 'gray' | 'dark' | 'image'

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
      <IconCross size="100%" />
    </button>
  )
}
