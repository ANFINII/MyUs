import { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import style from './SpeedControl.module.scss'

const SPEEDS = [0.25, 0.5, 0.6, 0.7, 0.75, 0.8, 0.9, 1, 1.1, 1.2, 1.25, 1.5, 1.75, 2, 3]

interface Props {
  value: number
  color: string
  className?: string
  onChange: (value: number) => void
}

export default function SpeedControl(props: Props): React.JSX.Element {
  const { value, color, className, onChange } = props

  const { t } = useTranslation()

  const index = SPEEDS.indexOf(value)
  const percent = (index / (SPEEDS.length - 1)) * 100
  const label = `${value.toFixed(2)}×`

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => onChange(SPEEDS[Number(e.target.value)] ?? 1)

  return (
    <div className={cx(style.speed, className)} style={{ '--bar-color': color } as React.CSSProperties}>
      <span className={style.label}>{t('player.speed')}</span>
      <div className={style.track}>
        <div className={style.rail}>
          <div className={style.fill} style={{ width: `${percent}%` }} />
        </div>
        <input type="range" min="0" max={SPEEDS.length - 1} value={index} aria-label={t('player.speed')} aria-valuetext={label} onChange={handleChange} className={style.range} />
      </div>
      <span className={style.value}>{label}</span>
    </div>
  )
}
