import cx from 'utils/functions/cx'
import IconCaret from 'components/parts/Icon/Caret'
import style from './SendButton.module.scss'

interface Props {
  title?: string
  color?: 'blue' | 'purple'
  disabled?: boolean
  onClick?: () => void
}

export default function SendButton(props: Props): React.JSX.Element {
  const { title, color = 'blue', disabled = false, onClick } = props

  return (
    <button type="submit" title={title} className={cx(style.send_button, style[color])} disabled={disabled} onClick={onClick}>
      <IconCaret size="16" type="right" />
    </button>
  )
}
