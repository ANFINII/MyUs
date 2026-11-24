import { MouseEvent, useState } from 'react'
import cx from 'utils/functions/cx'
import style from './ColorSelect.module.scss'

interface Option<T extends string> {
  value: T
  label: string
  color: string
}

interface Position {
  top: number
  left: number
  width: number
}

interface Props<T extends string> {
  options: Option<T>[]
  value: T
  disable?: boolean
  className?: string
  onChange?: (value: T) => void
}

export default function ColorSelect<T extends string>(props: Props<T>): React.JSX.Element {
  const { options, value, disable = false, className, onChange } = props

  const [position, setPosition] = useState<Position | null>(null)

  const selected = options.find((option) => option.value === value)

  const handleOpen = (e: MouseEvent<HTMLButtonElement>) => {
    if (position) return setPosition(null)
    const rect = e.currentTarget.getBoundingClientRect()
    setPosition({ top: rect.bottom + 4, left: rect.left, width: rect.width })
  }

  const handleClose = () => setPosition(null)

  const handleSelect = (next: T) => () => {
    onChange?.(next)
    setPosition(null)
  }

  return (
    <div className={cx(style.color_select, className)}>
      <button type="button" aria-haspopup="listbox" aria-expanded={!!position} disabled={disable} className={cx(style.select, position && style.open)} onClick={handleOpen}>
        <span className={style.swatch} style={{ background: selected?.color }} />
        <span className={style.label}>{selected?.label}</span>
      </button>
      {position && (
        <>
          <div className={style.cover} onClick={handleClose} />
          <ul role="listbox" className={style.list} style={position}>
            {options.map((option) => (
              <li key={option.value} role="option" aria-selected={option.value === value} className={cx(style.item, option.value === value && style.active)} onClick={handleSelect(option.value)}>
                <span className={style.swatch} style={{ background: option.color }} />
                <span className={style.label}>{option.label}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
