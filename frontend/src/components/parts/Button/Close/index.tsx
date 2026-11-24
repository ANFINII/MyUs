import { MouseEvent } from 'react'
import cx from 'utils/functions/cx'
import IconCross from 'components/parts/Icon/Cross'
import style from './Close.module.scss'

type CloseSize = 's' | 'm' | 'l' | 'xl'

const ICON_SIZE: Record<CloseSize, string> = { s: '16', m: '20', l: '24', xl: '32' }

interface Props {
  title?: string
  size?: CloseSize
  isDark?: boolean
  className?: string
  onClick: (e: MouseEvent<HTMLButtonElement>) => void
}

export default function ButtonClose(props: Props): React.JSX.Element {
  const { title, size = 'm', isDark = false, className, onClick } = props

  return (
    <button type="button" aria-label={title} title={title} className={cx(style.close, style[size], isDark && style.dark, className)} onClick={onClick}>
      <IconCross size={ICON_SIZE[size]} type="large" />
    </button>
  )
}
