import { ChangeEvent } from 'react'
import cx from 'utils/functions/cx'
import IconCheckBox from 'components/parts/Icon/CheckBox'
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
        <IconCheckBox size="12" type="check" className={style.check} />
        <IconCheckBox size="12" type="dash" className={style.dash} />
      </span>
      {label && (
        <label htmlFor={id || label} className={style.label}>
          {label}
        </label>
      )}
    </div>
  )
}
