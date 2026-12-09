import cx from 'utils/functions/cx'
import IconChevron from 'components/parts/Icon/Chevron'
import IconExpand from 'components/parts/Icon/Expand'
import style from './Expand.module.scss'

type Size = 's' | 'm'

const ICON_SIZE: Record<Size, string> = { s: '18', m: '20' }

interface Props {
  title: string
  size?: Size
  isExpand?: boolean
  isAccordion?: boolean
  background?: 'white' | 'gray' | 'dark' | 'image'
  className?: string
  onClick: () => void
}

export default function ButtonExpand(props: Props): React.JSX.Element {
  const { title, size = 'm', isExpand = false, isAccordion = false, background = 'white', className, onClick } = props

  return (
    <button type="button" aria-label={title} title={title} className={cx(style.expand, style[size], style[background], className)} onClick={onClick}>
      {isAccordion ? <IconChevron size="16" weight="bold" type={isExpand ? 'up' : 'down'} /> : <IconExpand size={ICON_SIZE[size]} type={isExpand ? 'collapse' : 'expand'} />}
    </button>
  )
}
