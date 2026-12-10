import IconBadge from 'components/parts/Icon/Badge'
import style from './ParentLabel.module.scss'

interface Props {
  children: React.ReactNode
}

export default function MediaParentLabel(props: Props): React.JSX.Element {
  const { children } = props

  return (
    <span className={style.label}>
      <IconBadge size="12" />
      {children}
    </span>
  )
}
