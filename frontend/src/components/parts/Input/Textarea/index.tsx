import { ChangeEvent, useState, useRef, useEffect } from 'react'
import cx from 'utils/functions/cx'
import { isEmpty } from 'utils/functions/validation'
import style from './Textarea.module.scss'

interface Props {
  label?: string
  value?: string
  name?: string
  defaultValue?: string
  placeholder?: string
  error?: string
  className?: string
  maxHeight?: 's' | 'm' | 'l'
  maxLength?: number
  required?: boolean
  disabled?: boolean
  autoFocus?: boolean
  onChange?: (e: ChangeEvent<HTMLTextAreaElement>) => void
}

export default function Textarea(props: Props): React.JSX.Element {
  const { label, value, error, className, maxHeight, maxLength, required = false, onChange, ...rest } = props

  const ref = useRef<HTMLTextAreaElement>(null)
  const [isValue, setIsValue] = useState<boolean>(false)

  const adjustHeight = () => {
    if (ref.current) {
      ref.current.style.height = '36px'
      ref.current.style.height = `${ref.current.scrollHeight}px`
    }
  }

  useEffect(() => adjustHeight(), [value])

  useEffect(() => {
    if (!ref.current) return
    const observer = new ResizeObserver(() => adjustHeight())
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  const isError = !!error || (error === '' && required && !isValue && isEmpty(value))

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    adjustHeight()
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
      <textarea {...rest} id={label} ref={ref} value={value} maxLength={maxLength} required={required} onChange={handleChange} className={cx(style.textarea, maxHeight && style[maxHeight], isError && style.error)} />
      {maxLength !== undefined && (
        <span className={style.counter}>
          {(value ?? '').length}/{maxLength}
        </span>
      )}
      {error && <p className={style.error_text}>{error}</p>}
    </div>
  )
}
