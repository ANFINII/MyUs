import { ChangeEvent } from 'react'
import { Option } from 'types/internal/common'
import IconCaret from 'components/parts/Icon/Caret'
import style from './Select.module.scss'

interface Props {
  id?: string
  name?: string
  'aria-label'?: string
  value: string
  options: Option[]
  placeholder?: string
  disabled?: boolean
  className?: string
  onChange?: (e: ChangeEvent<HTMLSelectElement>) => void
}

export default function Select(props: Props): React.JSX.Element {
  const { options, placeholder, ...rest } = props

  return (
    <div className={style.box}>
      <select {...rest}>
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
  )
}
