import cx from 'utils/functions/cx'
import IconCollapse from 'components/parts/Icon/Collapse'
import IconExpand from 'components/parts/Icon/Expand'
import style from './Expand.module.scss'

type Size = 's' | 'l'
type ButtonBackground = 'white' | 'gray' | 'dark' | 'image'

const ICON_SIZE: Record<Size, string> = { s: '12', l: '18' }

interface Props {
  title: string
  size?: Size
  isExpand?: boolean
  background?: ButtonBackground
  className?: string
  onClick: () => void
}

export default function ButtonExpand(props: Props): React.JSX.Element {
  const { title, size = 's', isExpand = false, background = 'white', className, onClick } = props

  return (
    <button type="button" aria-label={title} title={title} className={cx(style.expand, style[size], style[background], className)} onClick={onClick}>
      {isExpand ? <IconCollapse size={ICON_SIZE[size]} /> : <IconExpand size={ICON_SIZE[size]} />}
    </button>
  )
}
