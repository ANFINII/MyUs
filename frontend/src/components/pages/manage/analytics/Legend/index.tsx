import style from './Legend.module.scss'

interface Props {
  children: React.ReactNode
}

export default function AnalyticsLegend(props: Props): React.JSX.Element {
  const { children } = props

  return <div className={style.legend}>{children}</div>
}
