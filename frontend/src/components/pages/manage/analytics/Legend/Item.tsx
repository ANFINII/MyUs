import style from './Legend.module.scss'

interface Props {
  children: React.ReactNode
}

export default function AnalyticsLegendItem(props: Props): React.JSX.Element {
  const { children } = props

  return <span className={style.legend_item}>{children}</span>
}
