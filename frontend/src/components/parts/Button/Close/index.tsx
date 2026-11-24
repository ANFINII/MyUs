import { MouseEvent } from 'react'
import cx from 'utils/functions/cx'
import IconCross from 'components/parts/Icon/Cross'
import style from './Close.module.scss'

type CloseSize = 'xs' | 's' | 'm' | 'l' | 'xl'
type CloseWeight = 'thin' | 'regular'

const ICON_SIZE: Record<CloseSize, string> = { xs: '10', s: '12', m: '14', l: '16', xl: '28' }

interface Props {
  title?: string
  size?: CloseSize
  weight?: CloseWeight
  isDark?: boolean
  className?: string
  onClick: (e: MouseEvent<HTMLButtonElement>) => void
}

export default function ButtonClose(props: Props): React.JSX.Element {
  const { title, size = 'm', weight = 'regular', isDark = false, className, onClick } = props

  return (
    <button type="button" aria-label={title} title={title} className={cx(style.close, style[size], style[weight], isDark && style.dark, className)} onClick={onClick}>
      <IconCross size={ICON_SIZE[size]} type="line" />
    </button>
  )
}
