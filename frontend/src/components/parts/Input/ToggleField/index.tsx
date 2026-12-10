import cx from 'utils/functions/cx'
import IconToggle from 'components/parts/Icon/Toggle'
import style from './ToggleField.module.scss'

interface Props {
  label: string
  isActive: boolean
  disable?: boolean
  onClick?: () => void
}

export default function ToggleField(props: Props): React.JSX.Element {
  const { label, isActive, disable = false, onClick } = props

  return (
    <div className={cx(style.field, isActive && style.active, disable && style.disable)} onClick={onClick}>
      <span className={style.label}>{label}</span>
      <div className={style.toggle}>
        <IconToggle size="24" type={isActive ? 'on' : 'off'} />
      </div>
    </div>
  )
}
