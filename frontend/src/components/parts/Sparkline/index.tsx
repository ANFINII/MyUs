import style from './Sparkline.module.scss'

interface Props {
  values: number[]
}

export default function Sparkline(props: Props): React.JSX.Element {
  const { values } = props

  const min = Math.min(...values)
  const max = Math.max(...values)
  const toX = (index: number) => (values.length > 1 ? (index / (values.length - 1)) * 100 : 50)
  const toY = (value: number) => (max === min ? 16 : 28 - ((value - min) / (max - min)) * 24)
  const points = values.map((value, i) => `${toX(i)},${toY(value)}`).join(' ')

  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true" className={style.sparkline}>
      <polyline points={points} className={style.line} />
    </svg>
  )
}
