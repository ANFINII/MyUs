import cx from 'utils/functions/cx'
import style from './ColorSelect.module.scss'

interface Option<T extends string> {
  value: T
  label: string
  color: string
}

interface Props<T extends string> {
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}

export default function ColorSelect<T extends string>(props: Props<T>): React.JSX.Element {
  const { options, value, onChange } = props

  const selected = options.find((option) => option.value === value)

  return (
    <div className={style.colors}>
      <div className={style.swatches}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-label={option.label}
            title={option.label}
            className={cx(style.swatch, option.value === value && style.active)}
            style={{ background: option.color }}
            onClick={() => onChange(option.value)}
          />
        ))}
      </div>
      <span className={style.name}>{selected?.label}</span>
    </div>
  )
}
