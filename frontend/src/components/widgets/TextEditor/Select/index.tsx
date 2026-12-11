import { ComponentProps } from 'react'
import IconCaret from 'components/parts/Icon/Caret'
import Select from 'components/parts/Select'
import style from './Select.module.scss'

type Props = Omit<ComponentProps<typeof Select>, 'className'>

export default function EditorSelect(props: Props): React.JSX.Element {
  return (
    <div className={style.box}>
      <Select {...props} className={style.select} />
      <IconCaret size="10" type="down" className={style.caret} />
    </div>
  )
}
