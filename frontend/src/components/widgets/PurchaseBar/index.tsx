import cx from 'utils/functions/cx'
import style from './PurchaseBar.module.scss'

interface Props {
  title: string
  labels?: string[]
  isCenter?: boolean
  children: React.ReactNode
}

export default function PurchaseBar(props: Props): React.JSX.Element {
  const { title, labels = [], isCenter = false, children } = props

  return (
    <section className={cx(style.bar, isCenter && style.center)}>
      <p className={style.title}>{title}</p>
      <div className={style.labels}>
        {labels.map((label) => (
          <p key={label}>{label}</p>
        ))}
      </div>
      {children}
    </section>
  )
}
