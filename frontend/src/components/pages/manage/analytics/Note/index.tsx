import style from './Note.module.scss'

interface Props {
  children: React.ReactNode
}

export default function AnalyticsNote(props: Props): React.JSX.Element {
  const { children } = props

  return <p className={style.note}>{children}</p>
}
