import { ChangeEvent } from 'react'
import { Option } from 'types/internal/common'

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
  )
}
