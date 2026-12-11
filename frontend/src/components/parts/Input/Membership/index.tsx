import cx from 'utils/functions/cx'
import Button from 'components/parts/Button'
import style from './Membership.module.scss'

interface Props {
  label: string
  price: string
  action: string
  isActive?: boolean
  onClick: () => void
}

export default function InputMembership(props: Props): React.JSX.Element {
  const { label, price, action, isActive = false, onClick } = props

  return (
    <div className={style.box}>
      <label className={style.label}>{label}</label>
      <div className={cx(style.member, isActive && style.active)} onClick={onClick}>
        <span>{price}</span>
        <Button color="gold" size="s" name={action} />
      </div>
    </div>
  )
}
