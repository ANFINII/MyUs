import { ChangeEvent, useState } from 'react'
import cx from 'utils/functions/cx'
import { isEmpty } from 'utils/functions/validation'
import style from './Input.module.scss'

interface Props {
  label?: string
  value?: string
  type?: string
  name?: string
  defaultValue?: string
  placeholder?: string
  error?: string
  className?: string
  autoComplete?: string
  autoCapitalize?: string
  minLength?: number
  maxLength?: number
  required?: boolean
  disabled?: boolean
  autoFocus?: boolean
  spellCheck?: boolean
  action?: React.ReactNode
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void
  onClick?: (event: React.MouseEvent<HTMLInputElement>) => void
}

export default function Input(props: Props): React.JSX.Element {
  const { label, error, className, required = false, disabled = false, action, onChange, ...rest } = props

  const [isValue, setIsValue] = useState<boolean>(false)

  const isError = !!error || (error === '' && required && !isValue && isEmpty(rest.value))

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setIsValue(!isEmpty(e.target.value))
    onChange?.(e)
  }

  return (
    <div className={cx(style.box, className)}>
      {label && (
        <label htmlFor={label} className={style.label}>
          {label}
          {required && <span className={style.required}>*</span>}
        </label>
      )}
      <div className={style.field}>
        <input
          {...rest}
          id={label}
          required={required}
          disabled={disabled}
          onChange={handleChange}
          className={cx(style.input, isError && style.error, !!action && style.with_action)}
        />
        {action && <div className={style.action}>{action}</div>}
      </div>
      {error && <p className={style.error_text}>{error}</p>}
    </div>
  )
}
