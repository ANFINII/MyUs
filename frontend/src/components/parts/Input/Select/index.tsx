import { ChangeEvent } from 'react'
import { Option } from 'types/internal/common'
import cx from 'utils/functions/cx'
import IconCaret from 'components/parts/Icon/Caret'
import style from './Select.module.scss'

interface Props {
  label?: string
  value: string
  name?: string
  'aria-label'?: string
  placeholder?: string
  error?: string
  className?: string
  size?: 's' | 'm'
  color?: 'blue' | 'purple'
  options: Option[]
  full?: boolean
  isRound?: boolean
  required?: boolean
  disabled?: boolean
  onChange?: (e: ChangeEvent<HTMLSelectElement>) => void
}

export default function Select(props: Props): React.JSX.Element {
  const { label, value, name, placeholder, error, className, size = 'm', color = 'blue', options, full = false, isRound = false, required = false, disabled, onChange, ...rest } = props

  const isError = !!error || (error === '' && required && !value)

  return (
    <div className={cx(style.box, style[size], style[color], full && style.full, isRound && style.round, className)}>
      {label && (
        <label htmlFor={label} className={style.label}>
          {label}
          {required && <span className={style.required}>*</span>}
        </label>
      )}
      <div className={style.select_box}>
        <select {...rest} id={label} name={name} value={value} disabled={disabled} className={cx(style.select, isError && style.error)} onChange={onChange}>
          {placeholder && (
            <option value="" hidden>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
        <IconCaret size="10" type="down" className={style.caret} />
      </div>
      {error && <p className={style.error_text}>{error}</p>}
    </div>
  )
}
