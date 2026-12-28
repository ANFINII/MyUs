import CheckBox from 'components/parts/Input/CheckBox'
import style from './CheckGroup.module.scss'

interface Props<T extends string> {
  label: string
  note: string
  options: { label: string; value: T }[]
  values: T[]
  onChange: (values: T[]) => void
}

export default function CheckGroup<T extends string>(props: Props<T>): React.JSX.Element {
  const { label, note, options, values, onChange } = props

  const handleCheck = (value: T) => {
    if (!values.includes(value)) {
      onChange([...values, value])
      return
    }
    if (values.length > 1) onChange(values.filter((v) => v !== value))
  }

  return (
    <div className={style.box}>
      <p className={style.label}>{label}</p>
      <div className={style.items}>
        {options.map((o) => (
          <CheckBox key={o.value} label={o.label} id={`advertise_${o.value}`} checked={values.includes(o.value)} onChange={() => handleCheck(o.value)} />
        ))}
      </div>
      <p className={style.note}>{note}</p>
    </div>
  )
}
