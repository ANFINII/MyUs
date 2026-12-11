import { ChangeEvent } from 'react'
import cx from 'utils/functions/cx'
import style from './CheckBox.module.scss'

interface Props {
  label?: string
  id?: string
  name?: string
  className?: string
  checked?: boolean
  disabled?: boolean
  isIndeterminate?: boolean
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void
}

export default function CheckBox(props: Props): React.JSX.Element {
  const { label, id, className, isIndeterminate = false, ...rest } = props

  const handleIndeterminate = (el: HTMLInputElement | null) => {
    if (el) el.indeterminate = isIndeterminate
  }

  return (
    <div className={cx(style.checkbox, className)}>
      <span className={style.box}>
        <input {...rest} type="checkbox" id={id || label} className={style.input} ref={handleIndeterminate} />
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" width="12" height="12" className={style.check}>
          <path d="M2.5 6.4l2.4 2.4 4.6-5" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" width="12" height="12" className={style.dash}>
          <path d="M3 6h6" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </span>
      {label && (
        <label htmlFor={id || label} className={style.label}>
          {label}
        </label>
      )}
    </div>
  )
}
