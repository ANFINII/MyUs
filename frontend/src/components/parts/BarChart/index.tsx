import cx from 'utils/functions/cx'
import style from './BarChart.module.scss'

const DENSE_MIN = 60

type BarType = 'stack' | 'diverge' | 'bar'

interface BarSeries {
  label: string
  values: number[]
}

interface Props {
  label: string
  type: BarType
  labels: string[]
  series: BarSeries[]
  activeIndex?: number
  formatValue?: (value: number) => string
}

export default function BarChart(props: Props): React.JSX.Element {
  const { label, type, labels, series, activeIndex, formatValue = String } = props

  const totals = labels.map((_, i) => series.reduce((sum, s) => sum + (s.values[i] ?? 0), 0))
  const max = Math.max(1, ...(type === 'stack' ? totals : series.flatMap((s) => s.values)))
  const percent = (value: number) => `${(value / max) * 100}%`
  const title = (index: number) => [labels[index], ...series.map((s) => `${s.label} ${formatValue(s.values[index] ?? 0)}`)].join('　')
  const lastIndex = labels.length - 1
  const isEach = labels.length <= 7
  const axisLabels = isEach ? labels : [labels[0], labels[Math.floor(lastIndex / 2)], labels[lastIndex]]

  return (
    <div className={style.chart} role="img" aria-label={label}>
      <div className={style.legend}>
        {type !== 'bar' && series.map((s, i) => (
          <span key={s.label} className={style.legend_item}>
            <span className={cx(style.swatch, style[`series_${i}`])} />
            {s.label}
          </span>
        ))}
      </div>
      <div className={style.body}>
        <span className={style.max}>{formatValue(max)}</span>
        <div className={cx(style.plot, type === 'diverge' && style.diverge, labels.length > DENSE_MIN && style.dense)}>
          {labels.map((_, i) => (
            <div key={i} className={cx(style.column, type === 'stack' && style.stack)} title={title(i)}>
              {type === 'bar' && <span className={cx(style.bar, activeIndex === undefined || activeIndex === i ? style.series_0 : style.muted)} style={{ height: percent(series[0]?.values[i] ?? 0) }} />}
              {type === 'stack' && series.map((s, k) => <span key={k} className={cx(style.bar, style[`series_${k}`])} style={{ height: percent(s.values[i] ?? 0) }} />)}
              {type === 'diverge' && (
                <>
                  <div className={cx(style.half, style.up)}>
                    <span className={cx(style.bar, style.series_0)} style={{ height: percent(series[0]?.values[i] ?? 0) }} />
                  </div>
                  <div className={cx(style.half, style.down)}>
                    <span className={cx(style.bar, style.series_1)} style={{ height: percent(series[1]?.values[i] ?? 0) }} />
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className={cx(style.labels, isEach && style.each)}>
        {axisLabels.map((text, i) => (
          <span key={i}>{text}</span>
        ))}
      </div>
    </div>
  )
}
