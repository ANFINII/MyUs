import cx from 'utils/functions/cx'
import style from './Legend.module.scss'

interface Props {
  children: React.ReactNode
}

export default function AnalyticsLegend(props: Props): React.JSX.Element {
  const { children } = props

  return <div className={style.legend}>{children}</div>
}

interface ItemProps {
  children: React.ReactNode
}

export function AnalyticsLegendItem(props: ItemProps): React.JSX.Element {
  const { children } = props

  return <span className={style.legend_item}>{children}</span>
}

interface LineProps {
  isDash?: boolean
}

export function AnalyticsLegendLine(props: LineProps): React.JSX.Element {
  const { isDash } = props

  return <span className={cx(style.legend_line, isDash && style.dash)} />
}
