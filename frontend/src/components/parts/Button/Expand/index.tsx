import cx from 'utils/functions/cx'
import IconExpand from 'components/parts/Icon/Expand'
import style from './Expand.module.scss'

type Size = 's' | 'm'
type Background = 'white' | 'gray' | 'dark' | 'image'

const ICON_SIZE: Record<Size, string> = { s: '12', m: '18' }

interface Props {
  title: string
  size?: Size
  isExpand?: boolean
  background?: Background
  className?: string
  onClick: () => void
}

export default function ButtonExpand(props: Props): React.JSX.Element {
  const { title, size = 'm', isExpand = false, background = 'white', className, onClick } = props

  return (
    <button type="button" aria-label={title} title={title} className={cx(style.expand, style[size], style[background], className)} onClick={onClick}>
      <IconExpand size={ICON_SIZE[size]} type={isExpand ? 'collapse' : 'expand'} />
    </button>
  )
}
