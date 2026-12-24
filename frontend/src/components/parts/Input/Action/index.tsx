import cx from 'utils/functions/cx'
import Button from 'components/parts/Button'
import style from './Action.module.scss'

interface Props {
  label: string
  value: string
  action?: string
  color?: 'gold' | 'blue'
  isActive?: boolean
  disable?: boolean
  loading?: boolean
  onClick: () => void
}

export default function InputAction(props: Props): React.JSX.Element {
  const { label, value, action, color = 'gold', isActive = false, disable = false, loading = false, onClick } = props

  const isClickable = !!action && !disable && !loading

  return (
    <div className={style.box}>
      <label className={style.label}>{label}</label>
      <div className={cx(style.field, isActive && style.active, isClickable && style.clickable)} onClick={isClickable ? onClick : undefined}>
        <span>{value}</span>
        {action && <Button name={action} color={color} size="s" disabled={disable} loading={loading} />}
      </div>
    </div>
  )
}
