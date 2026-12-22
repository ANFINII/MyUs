import { MouseEvent, useState } from 'react'
import cx from 'utils/functions/cx'
import style from './ColorSelect.module.scss'

interface Option<T extends string> {
  value: T
  label: string
  color: string
}

const ITEM_HEIGHT = 40
const LIST_PADDING = 18
const LIST_MAX_HEIGHT = 300
const LIST_GAP = 4
const FOOTER_HEIGHT = 32

interface Position {
  top?: number
  bottom?: number
  left: number
  width: number
  maxHeight: number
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
  const handleClose = () => setPosition(null)

  const handleOpen = (e: MouseEvent<HTMLButtonElement>) => {
    if (position) return setPosition(null)
    const rect = e.currentTarget.getBoundingClientRect()
    const height = Math.min(options.length * ITEM_HEIGHT + LIST_PADDING, LIST_MAX_HEIGHT)
    const below = window.innerHeight - rect.bottom - FOOTER_HEIGHT - LIST_GAP
    const above = rect.top - LIST_GAP
    const isAbove = height > below && above > below
    const maxHeight = Math.min(isAbove ? above : below, LIST_MAX_HEIGHT)
    const place = isAbove ? { bottom: window.innerHeight - rect.top + LIST_GAP } : { top: rect.bottom + LIST_GAP }
    setPosition({ ...place, left: rect.left, width: rect.width, maxHeight })
  }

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
