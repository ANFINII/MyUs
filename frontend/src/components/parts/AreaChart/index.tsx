import { niceStep, smoothPath } from 'utils/functions/chart'
import cx from 'utils/functions/cx'
import style from './AreaChart.module.scss'

interface AreaSeries {
  label: string
  values: number[]
}

interface Props {
  label: string
  labels: string[]
  series: AreaSeries[]
  formatValue?: (value: number) => string
}

export default function AreaChart(props: Props): React.JSX.Element {
  const { label, labels, series, formatValue = String } = props

  const totals = labels.map((_, i) => series.reduce((sum, s) => sum + (s.values[i] ?? 0), 0))
  const max = Math.max(1, ...totals)
  const step = niceStep(max)
  const top = Math.ceil(max / step) * step
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => top - i * step)

  const toY = (value: number) => ((top - value) / top) * 100
  const toX = (index: number) => (labels.length > 1 ? (index / (labels.length - 1)) * 100 : 50)

  const lastIndex = labels.length - 1
  const axisLabels = [labels[0], labels[Math.floor(lastIndex / 2)], labels[lastIndex]]

  const bases = labels.map(() => 0)

  const areas = series.map((s) => {
    const lower = [...bases]
    const upper = bases.map((base, i) => base + (s.values[i] ?? 0))
    upper.forEach((value, i) => (bases[i] = value))
    const forward = smoothPath(upper.map((value, i) => [toX(i), toY(value)]))
    const backward = smoothPath(lower.map((value, i): [number, number] => [toX(i), toY(value)]).reverse()).replace('M', 'L')
    return { label: s.label, path: `${forward}${backward}Z` }
  })

  return (
    <div className={style.chart} role="img" aria-label={label}>
      <div className={style.legend}>
        {series.map((s, i) => (
          <span key={s.label} className={style.legend_item}>
            <span className={cx(style.swatch, style[`series_${i}`])} />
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
            {areas.map((area, i) => (
              <path key={area.label} d={area.path} className={cx(style.area, style[`series_${i}`])}>
                <title>{area.label}</title>
              </path>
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
