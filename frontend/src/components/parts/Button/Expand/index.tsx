import cx from 'utils/functions/cx'
import IconExpand from 'components/parts/Icon/Expand'
import style from './Expand.module.scss'

type Background = 'white' | 'gray' | 'dark' | 'image'

interface Props {
  title: string
  isExpand?: boolean
  background?: Background
  className?: string
  onClick: () => void
}

export default function ButtonExpand(props: Props): React.JSX.Element {
  const { title, isExpand = false, background = 'white', className, onClick } = props

  return (
    <button type="button" aria-label={title} title={title} className={cx(style.expand, style[background], className)} onClick={onClick}>
      <IconExpand size="20" type={isExpand ? 'collapse' : 'expand'} />
    </button>
  )
}
