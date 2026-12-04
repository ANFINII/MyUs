import { niceStep } from 'utils/functions/chart'
import cx from 'utils/functions/cx'
import style from './LineChart.module.scss'

interface LineSeries {
  label: string
  values: number[]
}

interface Props {
  label: string
  labels: string[]
  series: LineSeries[]
  formatValue?: (value: number) => string
}

export default function LineChart(props: Props): React.JSX.Element {
  const { label, labels, series, formatValue = String } = props

  const max = Math.max(1, ...series.flatMap((s) => s.values))
  const step = niceStep(max)
  const top = Math.ceil(max / step) * step
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => top - i * step)
  const toY = (value: number) => ((top - value) / top) * 100
  const toX = (index: number) => (labels.length > 1 ? (index / (labels.length - 1)) * 100 : 50)
  const axisLabels = labels.filter((_, i) => i % 7 === 0)

  return (
    <div className={style.chart} role="img" aria-label={label}>
      <div className={style.legend}>
        {series.map((s, i) => (
          <span key={s.label} className={style.legend_item}>
            <span className={cx(style.legend_line, style[`series_${i}`])} />
            {s.label}
          </span>
        ))}
      </div>
      <div className={style.body}>
        <div className={style.ticks}>
          {ticks.map((tick) => (
            <span key={tick}>{formatValue(tick)}</span>
          ))}
        </div>
        <div className={style.plot}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className={style.svg}>
            {ticks.map((tick) => (
              <line key={tick} x1="0" x2="100" y1={toY(tick)} y2={toY(tick)} className={style.grid} />
            ))}
            {series.map((s, i) => (
              <polyline key={s.label} points={s.values.map((value, k) => `${toX(k)},${toY(value)}`).join(' ')} className={cx(style.line, style[`series_${i}`])}>
                <title>{s.label}</title>
              </polyline>
            ))}
          </svg>
        </div>
      </div>
      <div className={style.labels}>
        {axisLabels.map((text, i) => (
          <span key={i}>{text}</span>
        ))}
      </div>
    </div>
  )
}
