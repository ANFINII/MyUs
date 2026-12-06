import cx from 'utils/functions/cx'
import style from './Legend.module.scss'

interface Props {
  isDash?: boolean
}

export default function AnalyticsLegendLine(props: Props): React.JSX.Element {
  const { isDash } = props

  return <span className={cx(style.legend_line, isDash && style.dash)} />
}
