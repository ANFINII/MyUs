import style from './Membership.module.scss'

interface Props {
  label: string
  price: string
  children: React.ReactNode
}

export default function InputMembership(props: Props): React.JSX.Element {
  const { label, price, children } = props

  return (
    <div className={style.box}>
      <label className={style.label}>{label}</label>
      <div className={style.member}>
        <span>{price}</span>
        {children}
      </div>
    </div>
  )
}
