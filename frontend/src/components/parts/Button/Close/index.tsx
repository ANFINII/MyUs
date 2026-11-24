import { MouseEvent } from 'react'
import cx from 'utils/functions/cx'
import IconCross from 'components/parts/Icon/Cross'
import style from './Close.module.scss'

interface Props {
  title?: string
  isDark?: boolean
  className?: string
  onClick: (e: MouseEvent<HTMLButtonElement>) => void
}

export default function ButtonClose(props: Props): React.JSX.Element {
  const { title, isDark = false, className, onClick } = props

  return (
    <button type="button" aria-label={title} title={title} className={cx(style.close, isDark && style.dark, className)} onClick={onClick}>
      <IconCross size="20" />
    </button>
  )
}
