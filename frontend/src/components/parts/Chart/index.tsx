import style from './Chart.module.scss'

const TICK_COUNT = 4

const niceStep = (range: number): number => {
  const raw = range / TICK_COUNT
  const base = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].find((m) => m * base >= raw) ?? 10
  return step * base
}

interface Props {
  label: string
  values: number[]
  labels: string[]
  formatValue?: (value: number) => string
}

export default function Chart(props: Props): React.JSX.Element {
  const { label, values, labels, formatValue = String } = props

  const max = Math.max(0, ...values)
  const min = Math.min(0, ...values)
  const step = niceStep(max - min || 1)
  const top = Math.ceil(max / step) * step || step
  const bottom = Math.floor(min / step) * step
  const ticks = Array.from({ length: Math.round((top - bottom) / step) + 1 }, (_, i) => top - i * step)
  const toY = (value: number) => ((top - value) / (top - bottom)) * 100
  const toX = (index: number) => (values.length > 1 ? (index / (values.length - 1)) * 100 : 50)
  const points = values.map((value, i) => `${toX(i)},${toY(value)}`).join(' ')
  const area = `0,${toY(bottom)} ${points} 100,${toY(bottom)}`

  return (
    <div className={style.chart}>
      <div className={style.body}>
        <div className={style.ticks}>
          {ticks.map((tick) => (
            <span key={tick}>{formatValue(tick)}</span>
          ))}
        </div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={label} className={style.plot}>
          {ticks.map((tick) => (
            <line key={tick} x1="0" x2="100" y1={toY(tick)} y2={toY(tick)} className={style.grid} />
          ))}
          <polygon points={area} className={style.area} />
          <polyline points={points} className={style.line} />
        </svg>
      </div>
      <div className={style.labels}>
        {labels.map((text, i) => (
          <span key={i}>{text}</span>
        ))}
      </div>
    </div>
  )
}
