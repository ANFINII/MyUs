import { PointerEvent, useState } from 'react'
import { niceStep } from 'utils/functions/chart'
import cx from 'utils/functions/cx'
import style from './Chart.module.scss'

interface ChartMarker {
  index: number
  label: string
}

interface Props {
  label: string
  values: number[]
  previousValues?: number[]
  labels: string[]
  previousLabel?: string
  markers?: ChartMarker[]
  formatValue?: (value: number) => string
}

export default function Chart(props: Props): React.JSX.Element {
  const { label, values, previousValues = [], labels, previousLabel, markers = [], formatValue = String } = props

  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  const handlePointer = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1)
    setActiveIndex(Math.round(ratio * (values.length - 1)))
  }
  const handleLeave = () => setActiveIndex(null)

  const max = Math.max(0, ...values, ...previousValues)
  const min = Math.min(0, ...values, ...previousValues)
  const step = niceStep(max - min || 1)
  const top = Math.ceil(max / step) * step || step
  const bottom = Math.floor(min / step) * step
  const ticks = Array.from({ length: Math.round((top - bottom) / step) + 1 }, (_, i) => top - i * step)
  const toY = (value: number) => ((top - value) / (top - bottom)) * 100
  const toX = (index: number) => (values.length > 1 ? (index / (values.length - 1)) * 100 : 50)
  const points = values.map((value, i) => `${toX(i)},${toY(value)}`).join(' ')
  const previousPoints = previousValues.map((value, i) => `${toX(i)},${toY(value)}`).join(' ')
  const area = `0,${toY(bottom)} ${points} 100,${toY(bottom)}`
  const lastIndex = labels.length - 1
  const axisLabels = [labels[0], labels[Math.floor(lastIndex / 2)], labels[lastIndex]]
  const activeValue = activeIndex !== null ? values[activeIndex] : undefined
  const activePrevious = activeIndex !== null ? previousValues[activeIndex] : undefined

  return (
    <div className={style.chart}>
      <div className={style.body}>
        <div className={style.ticks}>
          {ticks.map((tick) => (
            <span key={tick}>{formatValue(tick)}</span>
          ))}
        </div>
        <div className={style.plot} onPointerMove={handlePointer} onPointerDown={handlePointer} onPointerLeave={handleLeave}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={label} className={style.svg}>
            {ticks.map((tick) => (
              <line key={tick} x1="0" x2="100" y1={toY(tick)} y2={toY(tick)} className={style.grid} />
            ))}
            <polygon points={area} className={style.area} />
            {previousValues.length > 0 && <polyline points={previousPoints} className={style.previous} />}
            <polyline points={points} className={style.line} />
            {activeIndex !== null && <line x1={toX(activeIndex)} x2={toX(activeIndex)} y1="0" y2="100" className={style.cursor} />}
          </svg>
          {markers.map((marker) => (
            <div key={marker.index} className={style.marker} style={{ left: `${toX(marker.index)}%` }}>
              <span className={cx(style.marker_label, toX(marker.index) > 80 && style.reverse)}>{marker.label}</span>
            </div>
          ))}
          {activeIndex !== null && activeValue !== undefined && (
            <>
              <span className={style.dot} style={{ left: `${toX(activeIndex)}%`, top: `${toY(activeValue)}%` }} />
              <div className={style.tooltip} style={{ left: `${toX(activeIndex)}%` }}>
                <span className={style.tooltip_label}>{labels[activeIndex]}</span>
                <span className={style.tooltip_value}>{formatValue(activeValue)}</span>
                {activePrevious !== undefined && (
                  <span className={style.tooltip_label}>
                    {previousLabel} {formatValue(activePrevious)}
                  </span>
                )}
              </div>
            </>
          )}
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
